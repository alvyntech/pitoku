import { inTransaction, type Connection, type SqlValue } from '../database/connection'

/** Where ids and the time come from. Passed as a parameter so that tests have fixed values. */
export interface Runtime {
  newId(): string
  now(): Date
}

/** A command that must match a row. If it does not, nothing changes and the caller finds out. */
export function writeOne(
  connection: Connection,
  sql: string,
  values: SqlValue[],
  /** What must change along with it, in the same transaction. */
  also?: () => Promise<unknown>,
): Promise<void> {
  return inTransaction(connection, async () => {
    const { changes } = await connection.runAsync(sql, values)
    if (changes !== 1) throw new Error('Nothing was saved: the item no longer exists')
    await also?.()
  })
}
