import { expect, it } from 'vitest'

import {
  conferirData,
  dataDe,
  diaAnterior,
  diaDaSemana,
  inicioDaSemana,
  instanteDe,
  somarDias,
} from './data'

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

it('o dia é o do aparelho, mesmo perto da meia-noite', () => {
  expect(dataDe(new Date(2026, 11, 25, 0, 5))).toBe('2026-12-25')
  expect(dataDe(new Date(2026, 11, 25, 23, 55))).toBe('2026-12-25')
  expect(dataDe(new Date(2026, 0, 2, 12))).toBe('2026-01-02')
})

it('uma data vai ao calendário do aparelho e volta igual', () => {
  expect(dataDe(instanteDe('2026-03-02'))).toBe('2026-03-02')
  expect(instanteDe('2026-03-02').getHours()).toBe(12)
  expect(() => instanteDe('2026-02-30')).toThrow('Dados inválidos: data')
})

it.each([
  ['2026-03-01', '2026-02-28'],
  ['2027-01-01', '2026-12-31'],
])('o dia antes de %s é %s', (data, anterior) => {
  expect(diaAnterior(data)).toBe(anterior)
})

it.each([
  ['2026-12-28', 7, '2027-01-04'],
  ['2027-01-04', -7, '2026-12-28'],
  ['2026-10-26', 6, '2026-11-01'],
])('%s com %i dias é %s', (data, dias, esperada) => {
  expect(somarDias(data, dias)).toBe(esperada)
})

it('o dia da semana começa no domingo', () => {
  expect(diaDaSemana('2026-03-01')).toBe(0)
  expect(diaDaSemana('2026-12-25')).toBe(5)
})
