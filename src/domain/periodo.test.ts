import { expect, it } from 'vitest'

import { DadosInvalidos } from './dados-invalidos'
import { periodoPronto } from './periodo'

it.each([
  ['quatro_semanas', '2026-12-21', '2026-11-24'],
  ['quatro_semanas', '2027-01-05', '2026-12-09'],
  ['doze_semanas', '2026-12-21', '2026-09-29'],
  ['este_ano', '2026-12-21', '2026-01-01'],
  ['este_ano', '2027-01-01', '2027-01-01'],
] as const)('%s, em %s, começa em %s e acaba hoje', (qual, hoje, inicio) => {
  expect(periodoPronto(qual, hoje)).toEqual({ inicio, fim: hoje })
})

it('recusa um dia que não existe', () => {
  expect(() => periodoPronto('quatro_semanas', '2026-02-30')).toThrow(DadosInvalidos)
})
