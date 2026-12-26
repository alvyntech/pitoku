import { describe, expect, it } from 'vitest'

import {
  horasValidas,
  lerHoras,
  lerRascunho,
  novoRascunho,
  registroDoRascunho,
  temAlgoEscrito,
  temConteudo,
  type Rascunho,
} from './rascunho'
import { prepararRegistro, TIPOS_DE_REGISTRO } from './registro'

const data = '2026-03-02'

const cheio = {
  nota: 'A direção ligou às 10 h. Saiu 2 h antes e ninguém respondeu.',
  papel: 'direcao',
  meio: 'ligacao',
  horasFora: '1,5',
  aguardandoResposta: true,
  apoioId: 'apoio-1',
} as const

const guardado = (rascunho: Rascunho) => prepararRegistro(registroDoRascunho(rascunho))

describe.each(TIPOS_DE_REGISTRO)('%s', (tipo) => {
  it('só com a data, já pode ser guardado', () => {
    expect(guardado(novoRascunho(tipo, data))).toEqual({
      tipo,
      data,
      nota: null,
      papel: null,
      meio: null,
      horasFora: null,
      aguardandoResposta: false,
      respondidaEm: null,
      apoioId: null,
    })
  })

  // ADR 0003: a nota fala de horas, de quem ligou e de resposta, e o app não tira nada disso dela.
  it('guarda a nota como foi escrita e não deduz nenhum campo', () => {
    const vazio = guardado(novoRascunho(tipo, data))
    expect(guardado({ ...novoRascunho(tipo, data), nota: cheio.nota })).toEqual({
      ...vazio,
      nota: cheio.nota,
    })
  })
})

it.each([
  ['dia_completo', {}],
  ['dia_encurtado', { horasFora: 1.5, papel: 'direcao' }],
  ['ficar_em_casa', { papel: 'direcao' }],
  ['incidente', { papel: 'direcao' }],
  ['conversa', { papel: 'direcao', meio: 'ligacao', aguardandoResposta: true }],
  ['funcionou', { apoioId: 'apoio-1' }],
] as const)('%s leva ao diário só os campos dele', (tipo, campos) => {
  const vazio = guardado(novoRascunho(tipo, data))
  expect(guardado({ tipo, data, ...cheio })).toEqual({ ...vazio, nota: cheio.nota, ...campos })
})

it('horas mal escritas não impedem de guardar depois de trocar de tipo', () => {
  const rascunho = { ...novoRascunho('dia_encurtado', data), horasFora: '99' }
  expect(() => registroDoRascunho(rascunho)).toThrow('Dados inválidos: horasFora')
  expect(guardado({ ...rascunho, tipo: 'incidente' }).horasFora).toBeNull()
})

it.each([
  ['', null],
  ['  ', null],
  ['2', 2],
  ['1,5', 1.5],
  ['1.25', 1.25],
  [' 1, ', 1],
  ['0', 0],
  ['24', 24],
])('lê %j como %s horas', (texto, horas) => {
  expect(lerHoras(texto)).toBe(horas)
  expect(horasValidas(texto)).toBe(true)
})

it.each(['25', '24,1', '-1', '1,5,0', 'duas', '1e1', ',5', '1h30'])('recusa %j', (texto) => {
  expect(horasValidas(texto)).toBe(false)
  expect(() => lerHoras(texto)).toThrow(/^Dados inválidos: horasFora$/)
})

describe('há algo que se perderia', () => {
  it('não, com só o tipo e a data', () => {
    for (const tipo of TIPOS_DE_REGISTRO) expect(temConteudo(novoRascunho(tipo, data))).toBe(false)
    expect(temConteudo({ ...novoRascunho('incidente', data), nota: ' \n ' })).toBe(false)
    expect(temAlgoEscrito({ ...novoRascunho('incidente', data), nota: ' \n ' })).toBe(false)
  })

  it.each([
    ['incidente', { nota: 'Uma frase' }],
    ['incidente', { papel: 'direcao' }],
    ['conversa', { meio: 'email' }],
    ['conversa', { aguardandoResposta: true }],
    ['dia_encurtado', { horasFora: '1' }],
    ['funcionou', { apoioId: 'apoio-1' }],
  ] as const)('sim, em %s com %o', (tipo, campo) => {
    expect(temConteudo({ ...novoRascunho(tipo, data), ...campo })).toBe(true)
    // Dia completo só tem a nota. O que ele não mostra não segura a pessoa na tela.
    expect(temConteudo({ ...novoRascunho('dia_completo', data), ...campo })).toBe('nota' in campo)
    // Mas continua escrito, e volta com o tipo anterior.
    expect(temAlgoEscrito({ ...novoRascunho('dia_completo', data), ...campo })).toBe(true)
  })
})

describe('o rascunho guardado', () => {
  it('volta igual, mesmo no meio de uma palavra', () => {
    const rascunho: Rascunho = { tipo: 'conversa', data, ...cheio, nota: 'Perg ', horasFora: '1,' }
    expect(lerRascunho(JSON.stringify(rascunho))).toEqual(rascunho)
  })

  it('perde só o campo que esta versão não conhece', () => {
    const outro = { tipo: 'conversa', data, ...cheio, papel: 'zelador', meio: 7, novo: 'x' }
    expect(lerRascunho(JSON.stringify(outro))).toEqual({
      tipo: 'conversa',
      data,
      ...cheio,
      papel: null,
      meio: null,
    })
  })

  it.each(['{', 'null', '[]', '{"tipo":"suspensao","data":"2026-03-02"}', '{"tipo":"conversa"}'])(
    'não serve quando é %s',
    (json) => expect(lerRascunho(json)).toBeNull(),
  )
})
