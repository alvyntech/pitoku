import { inTransaction, type Connection } from './connection'
import { MIGRATIONS } from './migrations'

/**
 * Brings the database to the version of this app. The version is kept in `PRAGMA user_version`, and each
 * migration goes in whole or not at all. A database made by a newer app comes back untouched.
 */
export async function migrate(
  connection: Connection,
  migrations: readonly string[] = MIGRATIONS,
): Promise<'ready' | 'newer'> {
  const version = await readPragma(connection, 'user_version')
  if (version > migrations.length) return 'newer'

  // With foreign keys on, rebuilding a table would cascade and delete what points to it. Inside the
  // transaction this PRAGMA has no effect, so it comes first.
  await connection.execAsync('PRAGMA foreign_keys = OFF')
  for (const [index, sql] of migrations.entries()) {
    if (index < version) continue
    await inTransaction(connection, async () => {
      await connection.execAsync(sql)
      if (await connection.getFirstAsync('PRAGMA foreign_key_check', [])) {
        throw new Error(`Migration ${index + 1} left a row pointing to nothing`)
      }
      await connection.execAsync(`PRAGMA user_version = ${index + 1}`)
    })
  }

  await connection.execAsync('PRAGMA foreign_keys = ON')
  if ((await readPragma(connection, 'foreign_keys')) !== 1) {
    throw new Error('SQLite did not turn on the foreign keys')
  }
  return 'ready'
}

async function readPragma(
  connection: Connection,
  name: 'user_version' | 'foreign_keys',
): Promise<number> {
  const row = await connection.getFirstAsync<Record<string, number>>(`PRAGMA ${name}`, [])
  const value = row?.[name]
  if (value === undefined) throw new Error(`SQLite did not answer ${name}`)
  return value
}
