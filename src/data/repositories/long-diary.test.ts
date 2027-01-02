import { beforeAll, describe, expect, it } from 'vitest'

import { ENTRY_TYPES, type Entry } from '@/domain/entry'
import { criarRepositorios, type Repositorios } from '.'
import type { Conexao, Valor } from '../database/connection'
import { conexaoDeTeste } from '../database/test-connection'
import { migrar } from '../database/migrate'

// Uns três anos de registros fictícios, fora de ordem, com vários no mesmo dia.
const QUANTOS = 1000
const consultas: { sql: string; valores: Valor[] }[] = []
let conexao: Conexao
let registros: Repositorios['registros']
let perfilId: string
const todos: Entry[] = []

beforeAll(async () => {
  const banco = conexaoDeTeste()
  await migrar(banco)
  conexao = {
    ...banco,
    getAllAsync: (sql, valores) => {
      consultas.push({ sql, valores })
      return banco.getAllAsync(sql, valores)
    },
  }
  let passo = 0
  const repositorios = criarRepositorios(conexao, {
    novoId: () => `id-${++passo}`,
    agora: () => new Date(Date.UTC(2026, 0, 1, 0, 0, passo)),
  })
  registros = repositorios.registros
  const perfil = { nickname: 'Léo', grade: 8, region: 'br' }
  perfilId = (await repositorios.perfis.criar(perfil)).id
  const outro = (await repositorios.perfis.criar({ ...perfil, nickname: 'Bia' })).id
  for (let i = 0; i < QUANTOS; i++) {
    const tipo = ENTRY_TYPES[i % ENTRY_TYPES.length]!
    const data = new Date(Date.UTC(2024, 0, 1 + ((i * 7) % 600))).toISOString().slice(0, 10)
    const aguardandoResposta = tipo === 'chat' && i % 4 === 0
    todos.push(
      await registros.criar(perfilId, { type: tipo, date: data, waiting: aguardandoResposta }),
    )
  }
  await registros.criar(outro, { type: 'chat', date: '2025-01-01', waiting: true })
})

const esperado = (passa: (registro: Entry) => boolean) =>
  todos
    .filter(passa)
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
    .map(({ id }) => id)

describe('um diário com 1.000 registros', () => {
  it.each([
    ['sem filtro', {}, () => true],
    ['por tipo', { tipo: 'chat' }, ({ type: tipo }: Entry) => tipo === 'chat'],
    ['aguardando', { aguardandoResposta: true }, (r: Entry) => r.waiting],
    [
      'os dois juntos',
      { tipo: 'chat', aguardandoResposta: true },
      (r: Entry) => r.type === 'chat' && r.waiting,
    ],
    ['juntos e sem resultado', { tipo: 'incident', aguardandoResposta: true }, () => false],
  ] as const)('traz todos os que passam, em ordem: %s', async (nome, filtro, passa) => {
    const ids = (await registros.listar(perfilId, filtro)).map(({ id }) => id)
    expect(ids).toEqual(esperado(passa))
    if (!nome.includes('sem')) expect(ids.length).toBeGreaterThan(20)
  })

  it('procura pelo índice do perfil, e não na tabela inteira', async () => {
    await registros.listar(perfilId, { tipo: 'chat', aguardandoResposta: true })
    const { sql, valores } = consultas.at(-1)!
    const plano = await conexao.getAllAsync<{ detail: string }>(
      `EXPLAIN QUERY PLAN ${sql}`,
      valores,
    )
    expect(plano[0]?.detail).toContain('USING INDEX registro_do_perfil (perfil_id=?)')
  })
})
