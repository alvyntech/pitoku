import { expect, it } from 'vitest'

import { checkDate, dateOf, previousDay, weekdayOf, startOfWeek, instantOf, addDays } from './date'

it.each(['2026-03-02', '2024-02-29', '2026-12-31'])('accepts %s', (date) => {
  expect(checkDate(date)).toBe(date)
})

it.each(['', '02/03/2026', '2026-3-2', '2026-02-29', '2026-13-01', '2026-03-02T10:00:00Z'])(
  'rejects %j',
  (date) => {
    expect(() => checkDate(date)).toThrow('Dados inválidos: date')
  },
)

it.each([
  ['2026-03-02', '2026-03-02'], // segunda
  ['2026-03-05', '2026-03-02'],
  ['2026-03-08', '2026-03-02'], // domingo
  ['2026-03-01', '2026-02-23'],
  ['2027-01-01', '2026-12-28'],
])('the week of %s starts on %s', (date, monday) => {
  expect(startOfWeek(date)).toBe(monday)
})

it('does not calculate the week of a date that does not exist', () => {
  expect(() => startOfWeek('2026-02-30')).toThrow('Dados inválidos: week')
})

it('the day is the one on the device, even close to midnight', () => {
  expect(dateOf(new Date(2026, 11, 25, 0, 5))).toBe('2026-12-25')
  expect(dateOf(new Date(2026, 11, 25, 23, 55))).toBe('2026-12-25')
  expect(dateOf(new Date(2026, 0, 2, 12))).toBe('2026-01-02')
})

it('a date goes to the calendar of the device and comes back the same', () => {
  expect(dateOf(instantOf('2026-03-02'))).toBe('2026-03-02')
  expect(instantOf('2026-03-02').getHours()).toBe(12)
  expect(() => instantOf('2026-02-30')).toThrow('Dados inválidos: date')
})

it.each([
  ['2026-03-01', '2026-02-28'],
  ['2027-01-01', '2026-12-31'],
])('the day before %s is %s', (date, previous) => {
  expect(previousDay(date)).toBe(previous)
})

it.each([
  ['2026-12-28', 7, '2027-01-04'],
  ['2027-01-04', -7, '2026-12-28'],
  ['2026-10-26', 6, '2026-11-01'],
])('%s with %i days is %s', (date, days, expected) => {
  expect(addDays(date, days)).toBe(expected)
})

it('the day of the week starts on Sunday', () => {
  expect(weekdayOf('2026-03-01')).toBe(0)
  expect(weekdayOf('2026-12-25')).toBe(5)
})
