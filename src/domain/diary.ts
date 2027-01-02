import type { IsoDate } from './date'
import type { Entry } from './entry'

export type DiaryDay = { date: IsoDate; entries: Entry[] }

/** Junta os registros de cada dia. Mantém a ordem recebida, que já vem do mais recente. */
export function groupByDay(entries: readonly Entry[]): DiaryDay[] {
  const days: DiaryDay[] = []
  for (const entry of entries) {
    const last = days.at(-1)
    if (last?.date === entry.date) last.entries.push(entry)
    else days.push({ date: entry.date, entries: [entry] })
  }
  return days
}
