import { expect, it } from 'vitest'

import { groupByDay } from './diary'
import { prepareEntry, type Entry } from './entry'

const entry = (id: string, date: string): Entry => ({
  id,
  profileId: 'p1',
  createdAt: '2026-03-10T15:00:00.000Z',
  ...prepareEntry({ type: 'incident', date }),
})

it('groups the entries of the same day, without changing the order', () => {
  const list = [entry('c', '2026-03-06'), entry('b', '2026-03-06'), entry('a', '2026-02-06')]
  const days = groupByDay(list).map(({ date, entries }) => [date, entries.map((r) => r.id)])
  expect(days).toEqual([
    ['2026-03-06', ['c', 'b']],
    ['2026-02-06', ['a']],
  ])
})

it('without entries, there are no days', () => {
  expect(groupByDay([])).toEqual([])
})
