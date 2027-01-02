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

/** What goes encrypted in the file, as JSON. */
type Content = {
  /** The version of the database the tables came from: the position in `MIGRATIONS`. */
  version: number
  createdAt: string
  tables: Tables
}

/** An empty database that is gone once closed. The backup is checked in it, away from the saved diary. */
export type OpenMemory = () => Promise<Connection & { closeAsync(): Promise<void> }>

/** A backup that already passed every check, at the current database version. */
export type CheckedDiary = { createdAt: string; summary: DiarySummary; tables: Tables }

// The names always come from the database, never from the file: they go straight into the SQL.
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

/** Every table, with no separate list: a new table joins the backup by itself. */
async function readTables(connection: Connection): Promise<Tables> {
  const tables: Tables = {}
  for (const table of await tableNames(connection)) {
    // The creation order breaks ties between some items on the screen.
    tables[table] = await connection.getAllAsync<Row>(`SELECT * FROM ${table} ORDER BY rowid`, [])
  }
  return tables
}

const sameNames = (a: string[], b: string[]) =>
  a.length === b.length && a.every((name) => b.includes(name))

/** Removes what is in the database and puts these tables in its place. Call it inside a transaction. */
async function replaceTables(connection: Connection, tables: Tables): Promise<void> {
  const names = await tableNames(connection)
  if (!sameNames(names, Object.keys(tables)))
    throw new Error('The tables do not match the database')

  // The links are checked at COMMIT, not at each row. This way the order of the tables does not matter.
  await connection.execAsync('PRAGMA defer_foreign_keys = ON')
  for (const name of names) await connection.runAsync(`DELETE FROM ${name}`, [])
  for (const name of names) {
    const columns = await columnNames(connection, name)
    const insert = `INSERT INTO ${name} (${columns.join(', ')})
      VALUES (${columns.map(() => '?').join(', ')})`
    for (const row of tables[name] ?? []) {
      if (!sameNames(columns, Object.keys(row)))
        throw new Error('The columns do not match the database')
      await connection.runAsync(
        insert,
        columns.map((column) => row[column] ?? null),
      )
    }
  }
}

export async function dumpDiary(connection: Connection, now: Date): Promise<string> {
  // In the write queue, so that no write changes one table while the backup reads another.
  const tables = await inTransaction(connection, () => readTables(connection))
  const content: Content = {
    version: MIGRATIONS.length,
    createdAt: now.toISOString(),
    tables,
  }
  return JSON.stringify(content)
}

/** The diary in the database. Null if there is no profile yet. */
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

/** SQLite already checked types, codes and links. Here go the rules that only the domain knows. */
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
 * Builds the backup diary in a separate database, at the version it was saved in, and applies the
 * missing migrations. An old backup takes the same path as the database of someone updating the app.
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
    // The original error goes no further: it may carry an excerpt of the diary.
    throw error instanceof InvalidBackupError ? error : new InvalidBackupError('damaged')
  } finally {
    await memory.closeAsync().catch(() => undefined)
  }
}

/** Replaces the whole diary in one transaction. If anything fails, what was saved stays the same. */
export function replaceDiary(connection: Connection, { tables }: CheckedDiary): Promise<void> {
  return inTransaction(connection, () => replaceTables(connection, tables))
}
