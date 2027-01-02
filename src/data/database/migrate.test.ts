import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'

import { criarRepositorios } from '../repositories'
import type { Conexao } from './connection'
import { conexaoDeTeste } from './test-connection'
import { migrar } from './migrate'
import { MIGRACOES } from './migrations'

/** Um diário fictício como a primeira versão do app o deixou. Não mude: é o que está nos aparelhos. */
const DIARIO_NA_VERSAO_1 = `
INSERT INTO perfil VALUES ('p1', 'Léo', 8, 'br', '2026-03-01T12:00:00.000Z');
INSERT INTO meta VALUES
  ('m1', 'p1', 'Começar as atividades', 'Em 3 de 5', 0, '2026-03-01T12:01:00.000Z'),
  ('m2', 'p1', 'Participar em grupo', NULL, 1, '2026-03-01T12:02:00.000Z');
INSERT INTO apoio VALUES ('a1', 'p1', 'Roteiro visual', 0, '2026-03-01T12:03:00.000Z');
INSERT INTO revisao_semanal VALUES ('a1', '2026-03-02', 'partly');
INSERT INTO registro VALUES
  ('r1', 'p1', 'full_day', '2026-03-02', NULL, NULL, NULL, NULL, 0, NULL, NULL, '2026-03-02T20:00:00.000Z'),
  ('r2', 'p1', 'short_day', '2026-03-03', 'Saiu após o almoço.', 'coordinator', NULL, 1.5, 0, NULL, NULL, '2026-03-03T20:00:00.000Z'),
  ('r3', 'p1', 'stay_home', '2026-03-04', NULL, 'principal', NULL, NULL, 0, NULL, NULL, '2026-03-04T20:00:00.000Z'),
  ('r4', 'p1', 'incident', '2026-03-05', 'O sinal tocou na leitura.', NULL, NULL, NULL, 0, NULL, NULL, '2026-03-05T20:00:00.000Z'),
  ('r5', 'p1', 'chat', '2026-03-06', 'Perguntei da prova.', 'teacher', 'whatsapp', NULL, 1, NULL, NULL, '2026-03-06T20:00:00.000Z'),
  ('r6', 'p1', 'worked', '2026-03-07', 'Com o roteiro, começou logo.', NULL, NULL, NULL, 0, NULL, 'a1', '2026-03-07T20:00:00.000Z');
INSERT INTO registro_versao VALUES ('v1', 'r5',
  '{"type":"chat","date":"2026-03-06","note":"Perguntei.","role":null,"channel":null,"hoursOut":null,"waiting":true,"repliedOn":null,"supportId":null}',
  '2026-03-06T21:00:00.000Z');
`

/** Refaz a tabela que as outras apontam, o caso em que o SQLite mais facilmente perde dados. */
const REFAZER_REGISTRO = `
CREATE TABLE registro_novo (
  id TEXT PRIMARY KEY NOT NULL,
  perfil_id TEXT NOT NULL REFERENCES perfil (id) ON DELETE CASCADE,
  tipo TEXT NOT NULL,
  data TEXT NOT NULL,
  nota TEXT, papel TEXT, meio TEXT, horas_fora REAL,
  aguardando_resposta INTEGER NOT NULL DEFAULT 0,
  respondida_em TEXT,
  apoio_id TEXT REFERENCES apoio (id) ON DELETE SET NULL,
  criado_em TEXT NOT NULL,
  campo_novo TEXT
) STRICT;
INSERT INTO registro_novo SELECT *, NULL FROM registro;
DROP TABLE registro;
ALTER TABLE registro_novo RENAME TO registro;
`

async function diarioNaVersao1() {
  const conexao = conexaoDeTeste()
  await migrar(conexao, MIGRACOES.slice(0, 1))
  await conexao.execAsync(DIARIO_NA_VERSAO_1)
  return conexao
}

const TABELAS = ['perfil', 'meta', 'apoio', 'revisao_semanal', 'registro', 'registro_versao']

const retrato = (conexao: Conexao) =>
  Promise.all(TABELAS.map((tabela) => conexao.getAllAsync(`SELECT * FROM ${tabela}`, [])))

const versao = (conexao: Conexao) => conexao.getFirstAsync('PRAGMA user_version', [])

it('cria o banco vazio na versão atual, com as chaves estrangeiras ligadas', async () => {
  const conexao = conexaoDeTeste()
  expect(await migrar(conexao)).toBe('pronto')
  expect(await versao(conexao)).toEqual({ user_version: MIGRACOES.length })
  expect(await conexao.getFirstAsync('PRAGMA foreign_keys', [])).toEqual({ foreign_keys: 1 })
  expect((await retrato(conexao)).flat()).toEqual([])
})

it('abrir de novo não muda nada', async () => {
  const conexao = await diarioNaVersao1()
  await migrar(conexao)
  const antes = await retrato(conexao)
  await migrar(conexao)
  expect(await retrato(conexao)).toEqual(antes)
})

// Passa por todas as migrações, inclusive as que ainda vão existir.
it('o diário da versão 1 chega inteiro à versão atual', async () => {
  const conexao = await diarioNaVersao1()
  await migrar(conexao)

  const { perfis, metas, apoios, registros, revisoes } = criarRepositorios(conexao, {
    novoId: () => 'novo',
    agora: () => new Date(0),
  })
  expect(await perfis.atual()).toMatchObject({ nickname: 'Léo', grade: 8, region: 'br' })
  expect(await metas.listar('p1')).toMatchObject([
    { id: 'm1', text: 'Começar as atividades', criterion: 'Em 3 de 5', archived: false },
    { id: 'm2', text: 'Participar em grupo', criterion: null, archived: true },
  ])
  expect(await apoios.listar('p1')).toMatchObject([
    { id: 'a1', text: 'Roteiro visual', archived: false },
  ])
  expect(await revisoes.listar('p1', '2026-03-01', '2026-03-31')).toMatchObject([
    { supportId: 'a1', week: '2026-03-02', answer: 'partly' },
  ])
  expect(await registros.listar('p1')).toMatchObject([
    { id: 'r6', type: 'worked', note: 'Com o roteiro, começou logo.', supportId: 'a1' },
    { id: 'r5', type: 'chat', role: 'teacher', channel: 'whatsapp', waiting: true },
    { id: 'r4', type: 'incident', note: 'O sinal tocou na leitura.' },
    { id: 'r3', type: 'stay_home', role: 'principal' },
    { id: 'r2', type: 'short_day', hoursOut: 1.5, role: 'coordinator' },
    { id: 'r1', type: 'full_day', date: '2026-03-02', note: null },
  ])
  expect(await registros.versoes('r5')).toMatchObject([
    { changedAt: '2026-03-06T21:00:00.000Z', data: { note: 'Perguntei.', role: null } },
  ])
})

it('refazer a tabela de registros mantém todos eles, as versões e as ligações', async () => {
  const conexao = await diarioNaVersao1()
  const migracoes = [MIGRACOES[0]!, REFAZER_REGISTRO]
  const antes = await retrato(conexao)

  expect(await migrar(conexao, migracoes)).toBe('pronto')

  const comCampoNovo = (antes[4] as object[]).map((linha) => ({ ...linha, campo_novo: null }))
  expect(await retrato(conexao)).toEqual(antes.with(4, comCampoNovo))
  expect(await versao(conexao)).toEqual({ user_version: 2 })
  // As versões continuam presas à tabela nova.
  await conexao.runAsync('DELETE FROM registro WHERE id = ?', ['r5'])
  expect(await conexao.getAllAsync('SELECT * FROM registro_versao', [])).toEqual([])
})

it.each([
  ['um erro no meio', "UPDATE registro SET nota = 'trocada'; SELECT * FROM nao_existe;"],
  ['uma ligação quebrada', 'DELETE FROM perfil;'],
])('uma migração com %s não muda nada, e a próxima tentativa funciona', async (_caso, sql) => {
  const conexao = await diarioNaVersao1()
  const antes = await retrato(conexao)

  await expect(migrar(conexao, [MIGRACOES[0]!, sql])).rejects.toThrow()

  expect(await retrato(conexao)).toEqual(antes)
  expect(await versao(conexao)).toEqual({ user_version: 1 })
  expect(await migrar(conexao, [MIGRACOES[0]!, REFAZER_REGISTRO])).toBe('pronto')
})

it('não mexe em um banco feito por um app mais novo', async () => {
  const conexao = await diarioNaVersao1()
  await conexao.execAsync(`PRAGMA user_version = ${MIGRACOES.length + 1}`)
  const antes = await retrato(conexao)
  expect(await migrar(conexao)).toBe('mais-novo')
  expect(await retrato(conexao)).toEqual(antes)
  expect(await versao(conexao)).toEqual({ user_version: MIGRACOES.length + 1 })
})

async function colunas() {
  const conexao = conexaoDeTeste()
  await migrar(conexao)
  const linhas = await conexao.getAllAsync<{ tabela: string; coluna: string }>(
    `SELECT t.name AS tabela, c.name AS coluna
     FROM pragma_table_list t JOIN pragma_table_info(t.name) c
     WHERE t.schema = 'main' AND t.type = 'table' AND t.name NOT LIKE 'sqlite_%'
     ORDER BY t.name, c.cid`,
    [],
  )
  return linhas.map(({ tabela, coluna }) => `${tabela}.${coluna}`)
}

it('não há campo para diagnóstico, nome completo nem data de nascimento', async () => {
  const proibido = /nome|sobrenome|nasc|idade$|diag|laudo|cid|foto|cpf|email|telefone/
  const suspeitas = (await colunas()).filter((coluna) => proibido.test(coluna.split('.')[1]!))
  // A localidade é o lugar da escola, como "br".
  expect(suspeitas).toEqual(['perfil.localidade'])
})

it('o diagrama do banco tem as mesmas tabelas e colunas', async () => {
  const diagrama = readFileSync(
    new URL('../../../docs/diagrams/database.md', import.meta.url),
    'utf8',
  )
  const noDiagrama = [...diagrama.matchAll(/^ {4}([A-Z_]+) \{\n([^}]*)\}/gm)].flatMap(
    ([, tabela, corpo]) =>
      corpo!
        .trim()
        .split('\n')
        .map((linha) => `${tabela!.toLowerCase()}.${linha.trim().split(' ')[1]}`),
  )
  expect(noDiagrama.sort()).toEqual((await colunas()).sort())
})
