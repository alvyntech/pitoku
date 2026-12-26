import { expect, it } from 'vitest'

import { datas } from './pt-BR/datas'

const { porExtenso, curta } = datas()
const HOJE = '2026-12-25'

it.each([
  ['2026-12-25', 'sexta-feira, 25 de dezembro'],
  ['2026-03-01', 'domingo, 1º de março'],
  ['2025-12-31', 'quarta-feira, 31 de dezembro de 2025'],
])('%s por extenso é %s', (data, texto) => {
  expect(porExtenso(data, HOJE)).toBe(texto)
})

it.each([
  ['2026-12-25', 'Hoje'],
  ['2026-12-24', 'Ontem'],
  ['2026-12-23', '23 de dez'],
  ['2025-12-24', '24 de dez de 2025'],
])('%s na lista é %s', (data, texto) => {
  expect(curta(data, HOJE)).toBe(texto)
})
