import { dateOf, previousDay, weekdayOf, type IsoDate } from '@/domain/date'
import { endOfWeek } from '@/domain/review'

const DAYS = [
  'domingo',
  'segunda-feira',
  'terça-feira',
  'quarta-feira',
  'quinta-feira',
  'sexta-feira',
  'sábado',
]
const MONTHS = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
]

const parts = (date: IsoDate) => date.split('-').map(Number) as [number, number, number]
const ofYear = (date: IsoDate, today: IsoDate) =>
  date.slice(0, 4) === today.slice(0, 4) ? '' : ` de ${parts(date)[0]}`

const dayAndMonth = (date: IsoDate) => {
  const [, month, day] = parts(date)
  return `${day === 1 ? '1º' : day} de ${MONTHS[month - 1]}`
}

const long = (date: IsoDate, today: IsoDate) =>
  `${DAYS[weekdayOf(date)]}, ${dayAndMonth(date)}${ofYear(date, today)}`

// The year is shown only when it is not the current one.
export const dates = () => ({
  long,
  /** An instant from the database, in UTC, as the day and time of the device. */
  withTime(instant: string, today: IsoDate) {
    const local = new Date(instant)
    const minutes = String(local.getMinutes()).padStart(2, '0')
    return `${long(dateOf(local), today)}, ${local.getHours()}:${minutes}`
  },
  /** From Monday to Sunday, given the Monday. What the two days have in common is shown only once. */
  week(monday: IsoDate, today: IsoDate) {
    const sunday = endOfWeek(monday)
    const end = `${dayAndMonth(sunday)}${ofYear(sunday, today)}`
    if (monday.slice(0, 4) !== sunday.slice(0, 4))
      return `${dayAndMonth(monday)} de ${parts(monday)[0]} a ${dayAndMonth(sunday)} de ${parts(sunday)[0]}`
    if (monday.slice(0, 7) !== sunday.slice(0, 7)) return `${dayAndMonth(monday)} a ${end}`
    const day = parts(monday)[2]
    return `${day === 1 ? '1º' : day} a ${end}`
  },
  short(date: IsoDate, today: IsoDate) {
    if (date === today) return 'Hoje'
    if (date === previousDay(today)) return 'Ontem'
    const [, month, day] = parts(date)
    return `${day} de ${MONTHS[month - 1]!.slice(0, 3)}${ofYear(date, today)}`
  },
})
