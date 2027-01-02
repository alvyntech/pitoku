import { InvalidDataError } from './invalid-data'

/** Um dia do calendário, em AAAA-MM-DD. Não tem hora nem fuso. */
export type IsoDate = string

const FORMAT = /^(\d{4})-(\d{2})-(\d{2})$/

// As contas usam UTC só para não depender do fuso nem do horário de verão do aparelho.
function toUtc(date: IsoDate): Date | null {
  const parts = FORMAT.exec(date)
  if (!parts) return null
  const utc = new Date(Date.UTC(Number(parts[1]), Number(parts[2]) - 1, Number(parts[3])))
  // 30 de fevereiro vira 2 de março, e a volta não bate.
  return utc.toISOString().slice(0, 10) === date ? utc : null
}

export const isValidDate = (date: string): boolean => toUtc(date) !== null

export function checkDate(date: IsoDate, field = 'date'): IsoDate {
  if (!isValidDate(date)) throw new InvalidDataError(field)
  return date
}

/** O dia do calendário em que este instante cai no fuso do aparelho. */
export function dateOf(instant: Date): IsoDate {
  const year = String(instant.getFullYear()).padStart(4, '0')
  const month = String(instant.getMonth() + 1).padStart(2, '0')
  const day = String(instant.getDate()).padStart(2, '0')
  return checkDate(`${year}-${month}-${day}`)
}

/** Meio-dia desta data no fuso do aparelho, longe da virada do dia e do horário de verão. */
export function instantOf(date: IsoDate): Date {
  const [year, month, day] = checkDate(date).split('-').map(Number) as [number, number, number]
  return new Date(year, month - 1, day, 12)
}

export const previousDay = (date: IsoDate): IsoDate => addDays(date, -1)

/** Com um número negativo, volta no calendário. */
export function addDays(date: IsoDate, days: number): IsoDate {
  const utc = toUtc(checkDate(date))!
  utc.setUTCDate(utc.getUTCDate() + days)
  return utc.toISOString().slice(0, 10)
}

/** De 0, domingo, a 6, sábado. */
export const weekdayOf = (date: IsoDate): number => toUtc(checkDate(date))!.getUTCDay()

/** A segunda-feira da semana desta data. É ela que identifica a semana na revisão dos apoios. */
export function startOfWeek(date: IsoDate): IsoDate {
  const utc = toUtc(date)
  if (!utc) throw new InvalidDataError('week')
  utc.setUTCDate(utc.getUTCDate() - ((utc.getUTCDay() + 6) % 7))
  return utc.toISOString().slice(0, 10)
}
