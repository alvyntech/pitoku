import { expect, it } from 'vitest'

import { dates } from './pt-BR/dates'

const { long, withTime, short, week } = dates()
const TODAY = '2026-12-25'

it.each([
  ['2026-12-25', 'sexta-feira, 25 de dezembro'],
  ['2026-03-01', 'domingo, 1º de março'],
  ['2025-12-31', 'quarta-feira, 31 de dezembro de 2025'],
])('%s in full is %s', (date, text) => {
  expect(long(date, TODAY)).toBe(text)
})

it('an instant shows the day and the time of the device', () => {
  const instant = (...parts: [number, number, number, number, number]) =>
    new Date(...parts).toISOString()
  expect(withTime(instant(2026, 11, 25, 14, 5), TODAY)).toBe('sexta-feira, 25 de dezembro, 14:05')
  expect(withTime(instant(2025, 11, 31, 23, 59), TODAY)).toBe(
    'quarta-feira, 31 de dezembro de 2025, 23:59',
  )
})

it.each([
  ['2026-12-25', 'Hoje'],
  ['2026-12-24', 'Ontem'],
  ['2026-12-23', '23 de dez'],
  ['2025-12-24', '24 de dez de 2025'],
])('%s in the list is %s', (date, text) => {
  expect(short(date, TODAY)).toBe(text)
})

it.each([
  ['2026-12-21', '21 a 27 de dezembro'],
  ['2026-06-01', '1º a 7 de junho'],
  ['2026-10-26', '26 de outubro a 1º de novembro'],
  ['2025-12-15', '15 a 21 de dezembro de 2025'],
  ['2025-09-29', '29 de setembro a 5 de outubro de 2025'],
  ['2026-12-28', '28 de dezembro de 2026 a 3 de janeiro de 2027'],
])('the week of %s is %s', (monday, text) => {
  expect(week(monday, TODAY)).toBe(text)
})
