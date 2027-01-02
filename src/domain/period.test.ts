import { expect, it } from 'vitest'

import { InvalidDataError } from './invalid-data'
import { presetPeriod } from './period'

it.each([
  ['four_weeks', '2026-12-21', '2026-11-24'],
  ['four_weeks', '2027-01-05', '2026-12-09'],
  ['twelve_weeks', '2026-12-21', '2026-09-29'],
  ['this_year', '2026-12-21', '2026-01-01'],
  ['this_year', '2027-01-01', '2027-01-01'],
] as const)('%s, on %s, starts on %s and ends today', (which, today, start) => {
  expect(presetPeriod(which, today)).toEqual({ start, end: today })
})

it('rejects a day that does not exist', () => {
  expect(() => presetPeriod('four_weeks', '2026-02-30')).toThrow(InvalidDataError)
})
