import { expect, it } from 'vitest'

import { metaEmAberto, perguntaDaMeta, prepararApoio, prepararMeta } from './plano'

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

it.each([
  { criterio: null, arquivada: false, esperada: 'Como saber?' },
  { criterio: 'Em 3 de 5 atividades', arquivada: false, esperada: null },
  { criterio: null, arquivada: true, esperada: null },
  { criterio: 'Em 3 de 5 atividades', arquivada: true, esperada: null },
])(
  'com critério $criterio e arquivada $arquivada, a pergunta é $esperada',
  ({ esperada, ...meta }) => {
    expect(perguntaDaMeta(meta, 'Como saber?')).toBe(esperada)
  },
)

it('meta e apoio precisam de uma frase', () => {
  expect(() => prepararMeta({ texto: ' ' })).toThrow('Dados inválidos: texto')
  expect(() => prepararApoio({ texto: ' ' })).toThrow('Dados inválidos: texto')
})
