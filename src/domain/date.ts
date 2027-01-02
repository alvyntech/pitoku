import { InvalidDataError } from './invalid-data'

/** A calendar day, in YYYY-MM-DD. It has no time or time zone. */
export type IsoDate = string

const FORMAT = /^(\d{4})-(\d{2})-(\d{2})$/

// The math uses UTC only to avoid depending on the time zone or daylight saving time of the device.
function toUtc(date: IsoDate): Date | null {
  const parts = FORMAT.exec(date)
  if (!parts) return null
  const utc = new Date(Date.UTC(Number(parts[1]), Number(parts[2]) - 1, Number(parts[3])))
  // February 30 becomes March 2, and the way back does not match.
  return utc.toISOString().slice(0, 10) === date ? utc : null
}

export const isValidDate = (date: string): boolean => toUtc(date) !== null

export function checkDate(date: IsoDate, field = 'date'): IsoDate {
  if (!isValidDate(date)) throw new InvalidDataError(field)
  return date
}

/** The calendar day this instant falls on in the time zone of the device. */
export function dateOf(instant: Date): IsoDate {
  const year = String(instant.getFullYear()).padStart(4, '0')
  const month = String(instant.getMonth() + 1).padStart(2, '0')
  const day = String(instant.getDate()).padStart(2, '0')
  return checkDate(`${year}-${month}-${day}`)
}

/** Noon on this date in the time zone of the device, far from midnight and from daylight saving changes. */
export function instantOf(date: IsoDate): Date {
  const [year, month, day] = checkDate(date).split('-').map(Number) as [number, number, number]
  return new Date(year, month - 1, day, 12)
}

export const previousDay = (date: IsoDate): IsoDate => addDays(date, -1)

/** A negative number goes back in the calendar. */
export function addDays(date: IsoDate, days: number): IsoDate {
  const utc = toUtc(checkDate(date))!
  utc.setUTCDate(utc.getUTCDate() + days)
  return utc.toISOString().slice(0, 10)
}

/** From 0, Sunday, to 6, Saturday. */
export const weekdayOf = (date: IsoDate): number => toUtc(checkDate(date))!.getUTCDay()

/** The Monday of the week of this date. It identifies the week in the weekly review of the supports. */
export function startOfWeek(date: IsoDate): IsoDate {
  const utc = toUtc(date)
  if (!utc) throw new InvalidDataError('week')
  utc.setUTCDate(utc.getUTCDate() - ((utc.getUTCDay() + 6) % 7))
  return utc.toISOString().slice(0, 10)
}
