import { afterEach, expect, it, vi } from 'vitest'

import { dataDe, inicioDaSemana } from './data'
import type { Apoio, Resposta } from './plano'
import { comResposta, fimDaSemana, historicoDasSemanas, revisaoDaSemana } from './revisao'

const apoio = (id: string, arquivado = false): Apoio => ({
  id,
  perfilId: 'p1',
  texto: id,
  arquivado,
})
const revisao = (apoioId: string, semana: string, resposta: Resposta = 'sim') => ({
  apoioId,
  semana,
  resposta,
})

afterEach(() => vi.unstubAllEnvs())

it.each([
  ['2026-12-21', '2026-12-27'],
  ['2026-12-27', '2026-12-27'],
  ['2027-01-01', '2027-01-03'], // vira o ano
  ['2024-02-26', '2024-03-03'], // ano bissexto
])('a semana de %s termina em %s', (dia, domingo) => {
  expect(fimDaSemana(dia)).toBe(domingo)
})

// O mesmo instante, perto da virada de domingo para segunda, cai em semanas diferentes.
it.each([
  ['America/Sao_Paulo', '2026-12-21'],
  ['Asia/Tokyo', '2026-12-28'],
])('em %s, a semana é a do calendário do aparelho', (fuso, semana) => {
  vi.stubEnv('TZ', fuso)
  expect(inicioDaSemana(dataDe(new Date('2026-12-28T02:30:00Z')))).toBe(semana)
})

it('a semana traz os apoios ativos, com nulo no que ninguém respondeu', () => {
  const apoios = [apoio('tempo'), apoio('pausa'), apoio('antigo', true), apoio('lugar', true)]
  const revisoes = [
    revisao('pausa', '2026-12-28', 'parte'),
    revisao('lugar', '2026-12-28', 'nao'),
    revisao('tempo', '2026-12-21'),
  ]
  const itens = revisaoDaSemana(apoios, revisoes, '2027-01-03')
  expect(itens.map(({ apoio: { id }, resposta }) => [id, resposta])).toEqual([
    ['tempo', null],
    ['pausa', 'parte'],
    ['lugar', 'nao'],
  ])
})

it('o histórico vai da semana passada à primeira com resposta, com as vazias no meio', () => {
  const revisoes = [revisao('tempo', '2026-12-14'), revisao('tempo', '2026-12-28', 'nao_sei')]
  const historico = historicoDasSemanas([apoio('tempo')], revisoes, '2027-01-06')
  expect(historico.map(({ semana, itens }) => [semana, itens.map((i) => i.resposta)])).toEqual([
    ['2026-12-28', ['nao_sei']],
    ['2026-12-21', []],
    ['2026-12-14', ['sim']],
  ])
})

it('um apoio sem resposta não entra nas semanas do histórico', () => {
  const apoios = [apoio('tempo'), apoio('criado depois')]
  const historico = historicoDasSemanas(apoios, [revisao('tempo', '2026-12-28')], '2027-01-06')
  expect(historico).toEqual([
    { semana: '2026-12-28', itens: [{ apoio: apoio('tempo'), resposta: 'sim' }] },
  ])
})

it('sem resposta em semanas anteriores, não há histórico', () => {
  expect(historicoDasSemanas([apoio('tempo')], [], '2027-01-06')).toEqual([])
  const destaSemana = [revisao('tempo', '2027-01-04')]
  expect(historicoDasSemanas([apoio('tempo')], destaSemana, '2027-01-06')).toEqual([])
})

it('responder troca só a resposta daquele apoio naquela semana, e nulo a tira', () => {
  const outras = [revisao('pausa', '2026-12-21'), revisao('tempo', '2026-12-14')]
  const antes = [...outras, revisao('tempo', '2026-12-21')]
  expect(comResposta(antes, 'tempo', '2026-12-21', 'nao')).toEqual([
    ...outras,
    revisao('tempo', '2026-12-21', 'nao'),
  ])
  expect(comResposta(antes, 'tempo', '2026-12-21', null)).toEqual(outras)
})
