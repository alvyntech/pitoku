import { checkInstant, InvalidBackupError, type DiarySummary } from '@/domain/backup'
import { InvalidDataError } from '@/domain/invalid-data'
import { startOfWeek } from '@/domain/date'
import { prepareProfile, type Profile } from '@/domain/profile'
import { prepareSupport, prepareGoal } from '@/domain/plan'
import { prepareEntry, type EntryData } from '@/domain/entry'
import { inTransaction, type Connection, type SqlValue } from '../database/connection'
import { migrate } from '../database/migrate'
import { MIGRATIONS } from '../database/migrations'
import { createRepositories } from '../repositories'

type Row = Record<string, SqlValue>
type Tables = Record<string, Row[]>

/** O que vai cifrado no arquivo, em JSON. */
type Content = {
  /** A versão do banco de onde as tabelas saíram: a posição em MIGRACOES. */
  version: number
  createdAt: string
  tables: Tables
}

/** Um banco vazio que some ao fechar. A cópia é conferida nele, longe do diário guardado. */
export type OpenMemory = () => Promise<Connection & { closeAsync(): Promise<void> }>

/** Uma cópia que já passou por todas as conferências, na versão atual do banco. */
export type CheckedDiary = { createdAt: string; summary: DiarySummary; tables: Tables }

// Os nomes vêm sempre do banco, e nunca do arquivo: eles entram direto no SQL.
async function tableNames(connection: Connection): Promise<string[]> {
  const rows = await connection.getAllAsync<{ name: string }>(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite~_%' ESCAPE '~'",
    [],
  )
  return rows.map(({ name }) => name)
}

async function columnNames(connection: Connection, table: string): Promise<string[]> {
  const rows = await connection.getAllAsync<{ name: string }>(`PRAGMA table_info(${table})`, [])
  return rows.map(({ name }) => name)
}

/** Todas as tabelas, sem lista à parte: uma tabela nova entra na cópia sozinha. */
async function readTables(connection: Connection): Promise<Tables> {
  const tables: Tables = {}
  for (const table of await tableNames(connection)) {
    // A ordem de criação desempata a de alguns itens na tela.
    tables[table] = await connection.getAllAsync<Row>(`SELECT * FROM ${table} ORDER BY rowid`, [])
  }
  return tables
}

const sameNames = (a: string[], b: string[]) =>
  a.length === b.length && a.every((name) => b.includes(name))

/** Tira o que está no banco e põe estas tabelas no lugar. Chame dentro de uma transação. */
async function replaceTables(connection: Connection, tables: Tables): Promise<void> {
  const names = await tableNames(connection)
  if (!sameNames(names, Object.keys(tables))) throw new Error('As tabelas não são as do banco')

  // As ligações são conferidas no COMMIT, e não a cada linha. Assim a ordem das tabelas não importa.
  await connection.execAsync('PRAGMA defer_foreign_keys = ON')
  for (const name of names) await connection.runAsync(`DELETE FROM ${name}`, [])
  for (const name of names) {
    const columns = await columnNames(connection, name)
    const insert = `INSERT INTO ${name} (${columns.join(', ')})
      VALUES (${columns.map(() => '?').join(', ')})`
    for (const row of tables[name] ?? []) {
      if (!sameNames(columns, Object.keys(row))) throw new Error('As colunas não são as do banco')
      await connection.runAsync(
        insert,
        columns.map((column) => row[column] ?? null),
      )
    }
  }
}

export async function dumpDiary(connection: Connection, now: Date): Promise<string> {
  // Na fila das escritas, para nenhuma mudar uma tabela enquanto a cópia lê a outra.
  const tables = await inTransaction(connection, () => readTables(connection))
  const content: Content = {
    version: MIGRATIONS.length,
    createdAt: now.toISOString(),
    tables,
  }
  return JSON.stringify(content)
}

/** O diário que está no banco. Nulo se ainda não há perfil. */
export async function summarizeDiary(connection: Connection): Promise<DiarySummary | null> {
  return connection.getFirstAsync<DiarySummary>(
    `SELECT nickname,
       (SELECT count(*) FROM entry) AS entries,
       (SELECT count(*) FROM goal) AS goals,
       (SELECT count(*) FROM support) AS supports
     FROM profile ORDER BY created_at, rowid LIMIT 1`,
    [],
  )
}

/** O SQLite já conferiu tipos, códigos e ligações. Aqui passam as regras que só o domínio conhece. */
async function checkRules(connection: Connection): Promise<void> {
  const { goals, supports, entries } = createRepositories(connection, {
    newId: () => '',
    now: () => new Date(0),
  })
  const profiles = await connection.getAllAsync<Profile>(
    'SELECT id, nickname, grade, region FROM profile',
    [],
  )
  for (const profile of profiles) {
    prepareProfile(profile)
    for (const goal of await goals.list(profile.id)) prepareGoal(goal)
    for (const support of await supports.list(profile.id)) prepareSupport(support)
    for (const entry of await entries.list(profile.id)) prepareEntry(entry)
  }
  const versions = await connection.getAllAsync<{ content: string }>(
    'SELECT content FROM entry_version',
    [],
  )
  for (const { content } of versions) prepareEntry(JSON.parse(content) as EntryData)
  const weeks = await connection.getAllAsync<{ week: string }>(
    'SELECT DISTINCT week FROM weekly_review',
    [],
  )
  for (const { week } of weeks) {
    if (startOfWeek(week) !== week) throw new InvalidDataError('week')
  }
}

function parseContent(text: string, currentVersion: number): Content {
  const { version, createdAt, tables } = JSON.parse(text) as Content
  if (!Number.isInteger(version) || version < 1) throw new InvalidDataError('version')
  if (version > currentVersion) throw new InvalidBackupError('newer')
  return { version, createdAt: checkInstant(createdAt, 'createdAt'), tables }
}

/**
 * Monta o diário da cópia em um banco à parte, na versão em que ele foi guardado, e aplica nele as
 * migrações que faltam. Uma cópia antiga passa pelo mesmo caminho que o banco de quem atualiza o app.
 */
export async function checkDiary(
  text: string,
  openMemory: OpenMemory,
  migrations: readonly string[] = MIGRATIONS,
): Promise<CheckedDiary> {
  const memory = await openMemory()
  try {
    const { version, createdAt, tables } = parseContent(text, migrations.length)
    await migrate(memory, migrations.slice(0, version))
    await inTransaction(memory, () => replaceTables(memory, tables))
    await migrate(memory, migrations)
    await checkRules(memory)
    const summary = await summarizeDiary(memory)
    if (!summary) throw new InvalidDataError('profile')
    return { createdAt, summary, tables: await readTables(memory) }
  } catch (error) {
    // O erro original não segue adiante: ele pode trazer um trecho do diário.
    throw error instanceof InvalidBackupError ? error : new InvalidBackupError('damaged')
  } finally {
    await memory.closeAsync().catch(() => undefined)
  }
}

/** Troca o diário inteiro em uma transação. Se algo falhar, o que estava guardado continua igual. */
export function replaceDiary(connection: Connection, { tables }: CheckedDiary): Promise<void> {
  return inTransaction(connection, () => replaceTables(connection, tables))
}
