export type SqlValue = string | number | null

/** The part of `SQLiteDatabase` that migrations and repositories use. In the tests, it is the Node SQLite. */
export interface Connection {
  execAsync(sql: string): Promise<void>
  runAsync(sql: string, values: SqlValue[]): Promise<{ changes: number }>
  getFirstAsync<T>(sql: string, values: SqlValue[]): Promise<T | null>
  getAllAsync<T>(sql: string, values: SqlValue[]): Promise<T[]>
}

const queues = new WeakMap<Connection, Promise<unknown>>()

/**
 * Every write goes through here, one at a time: it saves everything or nothing. Outside the queue, a
 * write would join the transaction of another and be undone with it. Do not nest calls: the inner one
 * would wait forever.
 *
 * `withExclusiveTransactionAsync` from expo-sqlite does not work here. It opens another connection,
 * without the key of the encrypted database.
 */
export function inTransaction<T>(connection: Connection, task: () => Promise<T>): Promise<T> {
  const previous = queues.get(connection) ?? Promise.resolve()
  const current = previous.then(() => run(connection, task))
  queues.set(
    connection,
    current.catch(() => undefined),
  )
  return current
}

async function run<T>(connection: Connection, task: () => Promise<T>): Promise<T> {
  await connection.execAsync('BEGIN IMMEDIATE')
  try {
    const result = await task()
    await connection.execAsync('COMMIT')
    return result
  } catch (error) {
    // SQLite may have already undone everything, on a full disk for example. The first error counts.
    await connection.execAsync('ROLLBACK').catch(() => undefined)
    throw error
  }
}
