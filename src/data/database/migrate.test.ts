import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'

import { createRepositories } from '../repositories'
import type { Connection } from './connection'
import { testConnection } from './test-connection'
import { migrate } from './migrate'
import { MIGRATIONS } from './migrations'

/**
 * A fictional diary as the first version of the app left it. Once the first family is invited, do not
 * change it: from then on, it is what is on the phones.
 */
const DIARY_AT_VERSION_1 = `
INSERT INTO profile VALUES ('p1', 'Léo', 8, 'br', '2026-03-01T12:00:00.000Z');
INSERT INTO goal VALUES
  ('m1', 'p1', 'Começar as atividades', 'Em 3 de 5', 0, '2026-03-01T12:01:00.000Z'),
  ('m2', 'p1', 'Participar em grupo', NULL, 1, '2026-03-01T12:02:00.000Z');
INSERT INTO support VALUES ('a1', 'p1', 'Roteiro visual', 0, '2026-03-01T12:03:00.000Z');
INSERT INTO weekly_review VALUES ('a1', '2026-03-02', 'partly');
INSERT INTO entry VALUES
  ('r1', 'p1', 'full_day', '2026-03-02', NULL, NULL, NULL, NULL, 0, NULL, NULL, '2026-03-02T20:00:00.000Z'),
  ('r2', 'p1', 'short_day', '2026-03-03', 'Saiu após o almoço.', 'coordinator', NULL, 1.5, 0, NULL, NULL, '2026-03-03T20:00:00.000Z'),
  ('r3', 'p1', 'stay_home', '2026-03-04', NULL, 'principal', NULL, NULL, 0, NULL, NULL, '2026-03-04T20:00:00.000Z'),
  ('r4', 'p1', 'incident', '2026-03-05', 'O sinal tocou na leitura.', NULL, NULL, NULL, 0, NULL, NULL, '2026-03-05T20:00:00.000Z'),
  ('r5', 'p1', 'chat', '2026-03-06', 'Perguntei da prova.', 'teacher', 'whatsapp', NULL, 1, NULL, NULL, '2026-03-06T20:00:00.000Z'),
  ('r6', 'p1', 'worked', '2026-03-07', 'Com o roteiro, começou logo.', NULL, NULL, NULL, 0, NULL, 'a1', '2026-03-07T20:00:00.000Z');
INSERT INTO entry_version VALUES ('v1', 'r5',
  '{"type":"chat","date":"2026-03-06","note":"Perguntei.","role":null,"channel":null,"hoursOut":null,"waiting":true,"repliedOn":null,"supportId":null}',
  '2026-03-06T21:00:00.000Z');
`

/** Rebuilds the table that others point to, the case where SQLite most easily loses data. */
const REBUILD_ENTRY = `
CREATE TABLE new_entry (
  id TEXT PRIMARY KEY NOT NULL,
  profile_id TEXT NOT NULL REFERENCES profile (id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  date TEXT NOT NULL,
  note TEXT, role TEXT, channel TEXT, hours_out REAL,
  waiting INTEGER NOT NULL DEFAULT 0,
  replied_on TEXT,
  support_id TEXT REFERENCES support (id) ON DELETE SET NULL,
  created_at TEXT NOT NULL,
  new_field TEXT
) STRICT;
INSERT INTO new_entry SELECT *, NULL FROM entry;
DROP TABLE entry;
ALTER TABLE new_entry RENAME TO entry;
`

async function diaryAtVersion1() {
  const connection = testConnection()
  await migrate(connection, MIGRATIONS.slice(0, 1))
  await connection.execAsync(DIARY_AT_VERSION_1)
  return connection
}

const TABLES = ['profile', 'goal', 'support', 'weekly_review', 'entry', 'entry_version']

const snapshot = (connection: Connection) =>
  Promise.all(TABLES.map((table) => connection.getAllAsync(`SELECT * FROM ${table}`, [])))

const version = (connection: Connection) => connection.getFirstAsync('PRAGMA user_version', [])

it('creates the empty database at the current version, with foreign keys on', async () => {
  const connection = testConnection()
  expect(await migrate(connection)).toBe('ready')
  expect(await version(connection)).toEqual({ user_version: MIGRATIONS.length })
  expect(await connection.getFirstAsync('PRAGMA foreign_keys', [])).toEqual({ foreign_keys: 1 })
  expect((await snapshot(connection)).flat()).toEqual([])
})

it('opening again changes nothing', async () => {
  const connection = await diaryAtVersion1()
  await migrate(connection)
  const before = await snapshot(connection)
  await migrate(connection)
  expect(await snapshot(connection)).toEqual(before)
})

// Goes through every migration, including the ones that do not exist yet.
it('the version 1 diary reaches the current version whole', async () => {
  const connection = await diaryAtVersion1()
  await migrate(connection)

  const { profiles, goals, supports, entries, reviews } = createRepositories(connection, {
    newId: () => 'new',
    now: () => new Date(0),
  })
  expect(await profiles.current()).toMatchObject({ nickname: 'Léo', grade: 8, region: 'br' })
  expect(await goals.list('p1')).toMatchObject([
    { id: 'm1', text: 'Começar as atividades', criterion: 'Em 3 de 5', archived: false },
    { id: 'm2', text: 'Participar em grupo', criterion: null, archived: true },
  ])
  expect(await supports.list('p1')).toMatchObject([
    { id: 'a1', text: 'Roteiro visual', archived: false },
  ])
  expect(await reviews.list('p1', '2026-03-01', '2026-03-31')).toMatchObject([
    { supportId: 'a1', week: '2026-03-02', answer: 'partly' },
  ])
  expect(await entries.list('p1')).toMatchObject([
    { id: 'r6', type: 'worked', note: 'Com o roteiro, começou logo.', supportId: 'a1' },
    { id: 'r5', type: 'chat', role: 'teacher', channel: 'whatsapp', waiting: true },
    { id: 'r4', type: 'incident', note: 'O sinal tocou na leitura.' },
    { id: 'r3', type: 'stay_home', role: 'principal' },
    { id: 'r2', type: 'short_day', hoursOut: 1.5, role: 'coordinator' },
    { id: 'r1', type: 'full_day', date: '2026-03-02', note: null },
  ])
  expect(await entries.versions('r5')).toMatchObject([
    { changedAt: '2026-03-06T21:00:00.000Z', data: { note: 'Perguntei.', role: null } },
  ])
})

it('rebuilding the entry table keeps all the entries, the versions and the links', async () => {
  const connection = await diaryAtVersion1()
  const migrations = [MIGRATIONS[0]!, REBUILD_ENTRY]
  const before = await snapshot(connection)

  expect(await migrate(connection, migrations)).toBe('ready')

  const withNewField = (before[4] as object[]).map((row) => ({ ...row, new_field: null }))
  expect(await snapshot(connection)).toEqual(before.with(4, withNewField))
  expect(await version(connection)).toEqual({ user_version: 2 })
  // The versions are still linked to the new table.
  await connection.runAsync('DELETE FROM entry WHERE id = ?', ['r5'])
  expect(await connection.getAllAsync('SELECT * FROM entry_version', [])).toEqual([])
})

it.each([
  ['an error halfway', "UPDATE entry SET note = 'trocada'; SELECT * FROM does_not_exist;"],
  ['a broken link', 'DELETE FROM profile;'],
])('a migration with %s changes nothing, and the next attempt works', async (_testCase, sql) => {
  const connection = await diaryAtVersion1()
  const before = await snapshot(connection)

  await expect(migrate(connection, [MIGRATIONS[0]!, sql])).rejects.toThrow()

  expect(await snapshot(connection)).toEqual(before)
  expect(await version(connection)).toEqual({ user_version: 1 })
  expect(await migrate(connection, [MIGRATIONS[0]!, REBUILD_ENTRY])).toBe('ready')
})

it('does not touch a database made by a newer app', async () => {
  const connection = await diaryAtVersion1()
  await connection.execAsync(`PRAGMA user_version = ${MIGRATIONS.length + 1}`)
  const before = await snapshot(connection)
  expect(await migrate(connection)).toBe('newer')
  expect(await snapshot(connection)).toEqual(before)
  expect(await version(connection)).toEqual({ user_version: MIGRATIONS.length + 1 })
})

async function columns() {
  const connection = testConnection()
  await migrate(connection)
  const rows = await connection.getAllAsync<{ tableName: string; columnName: string }>(
    `SELECT t.name AS tableName, c.name AS columnName
     FROM pragma_table_list t JOIN pragma_table_info(t.name) c
     WHERE t.schema = 'main' AND t.type = 'table' AND t.name NOT LIKE 'sqlite_%'
     ORDER BY t.name, c.cid`,
    [],
  )
  return rows.map(({ tableName: table, columnName: column }) => `${table}.${column}`)
}

it('there is no field for a diagnosis, full name or date of birth', async () => {
  const forbidden = /name|birth|age$|diag|report|cid|photo|cpf|email|phone/
  const suspects = (await columns()).filter((column) => forbidden.test(column.split('.')[1]!))
  // The nickname is what the app asks for in place of the name.
  expect(suspects).toEqual(['profile.nickname'])
})

it('the database diagram has the same tables and columns', async () => {
  const diagram = readFileSync(
    new URL('../../../docs/diagrams/database.md', import.meta.url),
    'utf8',
  )
  const inDiagram = [...diagram.matchAll(/^ {4}([A-Z_]+) \{\n([^}]*)\}/gm)].flatMap(
    ([, table, body]) =>
      body!
        .trim()
        .split('\n')
        .map((line) => `${table!.toLowerCase()}.${line.trim().split(' ')[1]}`),
  )
  expect(inDiagram.sort()).toEqual((await columns()).sort())
})
