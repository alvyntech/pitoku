import { afterEach, expect, it, vi } from 'vitest'

import { dateOf, startOfWeek } from './date'
import type { Support, Answer } from './plan'
import { withAnswer, endOfWeek, weekHistory, weekReview } from './review'

const support = (id: string, archived = false): Support => ({
  id,
  profileId: 'p1',
  text: id,
  archived,
})
const review = (supportId: string, week: string, answer: Answer = 'yes') => ({
  supportId,
  week,
  answer,
})

afterEach(() => vi.unstubAllEnvs())

it.each([
  ['2026-12-21', '2026-12-27'],
  ['2026-12-27', '2026-12-27'],
  ['2027-01-01', '2027-01-03'], // crosses into the new year
  ['2024-02-26', '2024-03-03'], // leap year
])('the week of %s ends on %s', (day, sunday) => {
  expect(endOfWeek(day)).toBe(sunday)
})

// The same instant, close to midnight between Sunday and Monday, falls in different weeks.
it.each([
  ['America/Sao_Paulo', '2026-12-21'],
  ['Asia/Tokyo', '2026-12-28'],
])('in %s, the week is the one on the calendar of the device', (timeZone, week) => {
  vi.stubEnv('TZ', timeZone)
  expect(startOfWeek(dateOf(new Date('2026-12-28T02:30:00Z')))).toBe(week)
})

it('the week has the active supports, with null where nobody answered', () => {
  const supports = [
    support('extraTime'),
    support('pause'),
    support('old', true),
    support('place', true),
  ]
  const reviews = [
    review('pause', '2026-12-28', 'partly'),
    review('place', '2026-12-28', 'no'),
    review('extraTime', '2026-12-21'),
  ]
  const items = weekReview(supports, reviews, '2027-01-03')
  expect(items.map(({ support: { id }, answer }) => [id, answer])).toEqual([
    ['extraTime', null],
    ['pause', 'partly'],
    ['place', 'no'],
  ])
})

it('the history goes from last week to the first one with an answer, with the empty ones in between', () => {
  const reviews = [review('extraTime', '2026-12-14'), review('extraTime', '2026-12-28', 'not_sure')]
  const history = weekHistory([support('extraTime')], reviews, '2027-01-06')
  expect(history.map(({ week, items }) => [week, items.map((i) => i.answer)])).toEqual([
    ['2026-12-28', ['not_sure']],
    ['2026-12-21', []],
    ['2026-12-14', ['yes']],
  ])
})

it('a support without an answer is not in the weeks of the history', () => {
  const supports = [support('extraTime'), support('created later')]
  const history = weekHistory(supports, [review('extraTime', '2026-12-28')], '2027-01-06')
  expect(history).toEqual([
    { week: '2026-12-28', items: [{ support: support('extraTime'), answer: 'yes' }] },
  ])
})

it('without an answer in previous weeks, there is no history', () => {
  expect(weekHistory([support('extraTime')], [], '2027-01-06')).toEqual([])
  const thisWeek = [review('extraTime', '2027-01-04')]
  expect(weekHistory([support('extraTime')], thisWeek, '2027-01-06')).toEqual([])
})

it('answering replaces only the answer of that support in that week, and null clears it', () => {
  const others = [review('pause', '2026-12-21'), review('extraTime', '2026-12-14')]
  const before = [...others, review('extraTime', '2026-12-21')]
  expect(withAnswer(before, 'extraTime', '2026-12-21', 'no')).toEqual([
    ...others,
    review('extraTime', '2026-12-21', 'no'),
  ])
  expect(withAnswer(before, 'extraTime', '2026-12-21', null)).toEqual(others)
})
