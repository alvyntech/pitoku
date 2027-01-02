import { addDays, type IsoDate } from './date'

/** Os dois dias entram no período. */
export type Period = { start: IsoDate; end: IsoDate }

export const PERIOD_PRESETS = ['four_weeks', 'twelve_weeks', 'this_year'] as const
export type PeriodPreset = (typeof PERIOD_PRESETS)[number]

/** Todos acabam hoje e contam o dia de hoje. */
export function presetPeriod(which: PeriodPreset, today: IsoDate): Period {
  const starts: Record<PeriodPreset, IsoDate> = {
    four_weeks: addDays(today, -27),
    twelve_weeks: addDays(today, -83),
    this_year: `${today.slice(0, 4)}-01-01`,
  }
  return { start: starts[which], end: today }
}
