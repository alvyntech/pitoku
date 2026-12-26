import { expect, it } from 'vitest'

import { agruparPorDia } from './diario'
import { prepararRegistro, type Registro } from './registro'

const registro = (id: string, data: string): Registro => ({
  id,
  perfilId: 'p1',
  criadoEm: '2026-03-10T15:00:00.000Z',
  ...prepararRegistro({ tipo: 'incidente', data }),
})

it('junta os registros do mesmo dia, sem mudar a ordem', () => {
  const lista = [
    registro('c', '2026-03-06'),
    registro('b', '2026-03-06'),
    registro('a', '2026-02-06'),
  ]
  const dias = agruparPorDia(lista).map(({ data, registros }) => [data, registros.map((r) => r.id)])
  expect(dias).toEqual([
    ['2026-03-06', ['c', 'b']],
    ['2026-02-06', ['a']],
  ])
})

it('sem registros, não há dias', () => {
  expect(agruparPorDia([])).toEqual([])
})
