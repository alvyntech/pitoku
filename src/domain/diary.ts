import type { IsoDate } from './date'
import type { Entry } from './entry'

export type DiaryDay = { date: IsoDate; entries: Entry[] }

/** Groups the entries of each day. Keeps the given order, which already starts with the most recent. */
export function groupByDay(entries: readonly Entry[]): DiaryDay[] {
  const days: DiaryDay[] = []
  for (const entry of entries) {
    const last = days.at(-1)
    if (last?.date === entry.date) last.entries.push(entry)
    else days.push({ date: entry.date, entries: [entry] })
  }
  return days
}
