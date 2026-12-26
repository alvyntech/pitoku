import { beforeAll, describe, expect, it } from 'vitest'

import { TIPOS_DE_REGISTRO, type Registro } from '@/domain/registro'
import { criarRepositorios, type Repositorios } from '.'
import type { Conexao, Valor } from '../banco/conexao'
import { conexaoDeTeste } from '../banco/conexao-de-teste'
import { migrar } from '../banco/migrar'

// Uns três anos de registros fictícios, fora de ordem, com vários no mesmo dia.
const QUANTOS = 1000
const consultas: { sql: string; valores: Valor[] }[] = []
let conexao: Conexao
let registros: Repositorios['registros']
let perfilId: string
const todos: Registro[] = []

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
  const perfil = { apelido: 'Léo', anoEscolar: 8, localidade: 'br' }
  perfilId = (await repositorios.perfis.criar(perfil)).id
  const outro = (await repositorios.perfis.criar({ ...perfil, apelido: 'Bia' })).id
  for (let i = 0; i < QUANTOS; i++) {
    const tipo = TIPOS_DE_REGISTRO[i % TIPOS_DE_REGISTRO.length]!
    const data = new Date(Date.UTC(2024, 0, 1 + ((i * 7) % 600))).toISOString().slice(0, 10)
    const aguardandoResposta = tipo === 'conversa' && i % 4 === 0
    todos.push(await registros.criar(perfilId, { tipo, data, aguardandoResposta }))
  }
  await registros.criar(outro, { tipo: 'conversa', data: '2025-01-01', aguardandoResposta: true })
})

const esperado = (passa: (registro: Registro) => boolean) =>
  todos
    .filter(passa)
    .sort((a, b) => b.data.localeCompare(a.data) || b.criadoEm.localeCompare(a.criadoEm))
    .map(({ id }) => id)

describe('um diário com 1.000 registros', () => {
  it.each([
    ['sem filtro', {}, () => true],
    ['por tipo', { tipo: 'conversa' }, ({ tipo }: Registro) => tipo === 'conversa'],
    ['aguardando', { aguardandoResposta: true }, (r: Registro) => r.aguardandoResposta],
    [
      'os dois juntos',
      { tipo: 'conversa', aguardandoResposta: true },
      (r: Registro) => r.tipo === 'conversa' && r.aguardandoResposta,
    ],
    ['juntos e sem resultado', { tipo: 'incidente', aguardandoResposta: true }, () => false],
  ] as const)('traz todos os que passam, em ordem: %s', async (nome, filtro, passa) => {
    const ids = (await registros.listar(perfilId, filtro)).map(({ id }) => id)
    expect(ids).toEqual(esperado(passa))
    if (!nome.includes('sem')) expect(ids.length).toBeGreaterThan(20)
  })

  it('procura pelo índice do perfil, e não na tabela inteira', async () => {
    await registros.listar(perfilId, { tipo: 'conversa', aguardandoResposta: true })
    const { sql, valores } = consultas.at(-1)!
    const plano = await conexao.getAllAsync<{ detail: string }>(
      `EXPLAIN QUERY PLAN ${sql}`,
      valores,
    )
    expect(plano[0]?.detail).toContain('USING INDEX registro_do_perfil (perfil_id=?)')
  })
})
