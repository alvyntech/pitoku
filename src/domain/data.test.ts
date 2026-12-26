import { expect, it } from 'vitest'

import { conferirData, inicioDaSemana } from './data'

it.each(['2026-03-02', '2024-02-29', '2026-12-31'])('aceita %s', (data) => {
  expect(conferirData(data)).toBe(data)
})

it.each(['', '02/03/2026', '2026-3-2', '2026-02-29', '2026-13-01', '2026-03-02T10:00:00Z'])(
  'recusa %j',
  (data) => {
    expect(() => conferirData(data)).toThrow('Dados inválidos: data')
  },
)

it.each([
  ['2026-03-02', '2026-03-02'], // segunda
  ['2026-03-05', '2026-03-02'],
  ['2026-03-08', '2026-03-02'], // domingo
  ['2026-03-01', '2026-02-23'],
  ['2027-01-01', '2026-12-28'],
])('a semana de %s começa em %s', (data, segunda) => {
  expect(inicioDaSemana(data)).toBe(segunda)
})

it('não calcula a semana de uma data que não existe', () => {
  expect(() => inicioDaSemana('2026-02-30')).toThrow('Dados inválidos: semana')
})
