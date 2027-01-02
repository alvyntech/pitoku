import { DatabaseSync } from 'node:sqlite'

import type { Connection } from './connection'

/** A real SQLite, in memory or in a file, with the same interface as expo-sqlite. For tests only. */
export function testConnection(file = ':memory:'): Connection & {
  closeAsync(): Promise<void>
} {
  const database = new DatabaseSync(file, { enableForeignKeyConstraints: false })
  // Does not wait for the disk on each write. The tests reopen the file but never power off the machine, and
  // with a busy disk that wait went over 1 second per write and made the tests time out.
  database.exec('PRAGMA synchronous = OFF')
  // On the device, each command finishes later. The wait lets two operations interleave here too.
  const after = async <T>(action: () => T): Promise<T> => {
    await new Promise((resolve) => setImmediate(resolve))
    return action()
  }
  return {
    execAsync: (sql) => after(() => database.exec(sql)),
    runAsync: (sql, values) =>
      after(() => ({ changes: Number(database.prepare(sql).run(...values).changes) })),
    getFirstAsync: <T>(sql: string, values: (string | number | null)[]) =>
      after(() => (database.prepare(sql).get(...values) ?? null) as T | null),
    getAllAsync: <T>(sql: string, values: (string | number | null)[]) =>
      after(() => database.prepare(sql).all(...values) as T[]),
    closeAsync: () => after(() => database.close()),
  }
}
