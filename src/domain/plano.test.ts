import { expect, it } from 'vitest'

import { metaEmAberto, prepararApoio, prepararMeta } from './plano'

it.each([undefined, null, '', '   '])('uma meta com critério %j fica em aberto', (criterio) => {
  const meta = prepararMeta({ texto: 'Participar das conversas em grupo', criterio })
  expect(meta.criterio).toBeNull()
  expect(metaEmAberto(meta)).toBe(true)
})

it('uma meta com critério não fica em aberto', () => {
  const meta = prepararMeta({ texto: 'Começar a tarefa', criterio: ' Em 3 de 5 atividades ' })
  expect(meta.criterio).toBe('Em 3 de 5 atividades')
  expect(metaEmAberto(meta)).toBe(false)
})

it('meta e apoio precisam de uma frase', () => {
  expect(() => prepararMeta({ texto: ' ' })).toThrow('Dados inválidos: texto')
  expect(() => prepararApoio({ texto: ' ' })).toThrow('Dados inválidos: texto')
})
