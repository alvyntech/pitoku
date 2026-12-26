import { describe, expect, it } from 'vitest'

import { prepararRegistro, TIPOS_DE_REGISTRO, type NovoRegistro } from './registro'

const data = '2026-03-02'

const tudo = {
  nota: 'Uma frase.',
  papel: 'direcao',
  meio: 'whatsapp',
  horasFora: 1.5,
  aguardandoResposta: false,
  respondidaEm: '2026-03-04',
  apoioId: 'apoio-1',
} as const

const vazio = {
  nota: null,
  papel: null,
  meio: null,
  horasFora: null,
  aguardandoResposta: false,
  respondidaEm: null,
  apoioId: null,
}

it.each(TIPOS_DE_REGISTRO)('%s: só a data é obrigatória', (tipo) => {
  expect(prepararRegistro({ tipo, data })).toEqual({ tipo, data, ...vazio })
  expect(() => prepararRegistro({ tipo } as NovoRegistro)).toThrow('Dados inválidos: data')
})

it.each([
  ['dia_completo', {}],
  ['dia_encurtado', { papel: 'direcao', horasFora: 1.5 }],
  ['ficar_em_casa', { papel: 'direcao' }],
  ['incidente', { papel: 'direcao' }],
  ['conversa', { papel: 'direcao', meio: 'whatsapp', respondidaEm: '2026-03-04' }],
  ['funcionou', { apoioId: 'apoio-1' }],
] as const)('%s guarda a nota e só os campos dele', (tipo, campos) => {
  expect(prepararRegistro({ tipo, data, ...tudo })).toEqual({
    tipo,
    data,
    ...vazio,
    nota: 'Uma frase.',
    ...campos,
  })
})

it('uma nota só com espaços fica vazia', () => {
  expect(prepararRegistro({ tipo: 'incidente', data, nota: ' \n ' }).nota).toBeNull()
})

it('uma conversa que volta a aguardar resposta perde a data da resposta', () => {
  const conversa = { tipo: 'conversa', data, respondidaEm: '2026-03-04' } as const
  expect(prepararRegistro({ ...conversa, aguardandoResposta: true })).toMatchObject({
    aguardandoResposta: true,
    respondidaEm: null,
  })
})

describe('recusa, sem repetir no erro o que foi escrito', () => {
  it.each([
    ['tipo', { tipo: 'suspensao' }],
    ['data', { data: '2026-02-30' }],
    ['papel', { papel: 'Fulana de Tal' }],
    ['meio', { meio: 'pombo' }],
    ['respondidaEm', { respondidaEm: 'ontem' }],
  ])('%s', (campo, mudanca) => {
    const dados = { tipo: 'conversa', data, ...mudanca } as NovoRegistro
    expect(() => prepararRegistro(dados)).toThrow(new RegExp(`^Dados inválidos: ${campo}$`))
  })

  it.each([-1, 24.5, Number.NaN])('%s horas fora', (horasFora) => {
    expect(() => prepararRegistro({ tipo: 'dia_encurtado', data, horasFora })).toThrow(
      'Dados inválidos: horasFora',
    )
  })
})
