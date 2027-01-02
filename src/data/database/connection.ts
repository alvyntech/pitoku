export type SqlValue = string | number | null

/** A parte do `SQLiteDatabase` que as migrações e os repositórios usam. Nos testes, é o SQLite do Node. */
export interface Connection {
  execAsync(sql: string): Promise<void>
  runAsync(sql: string, values: SqlValue[]): Promise<{ changes: number }>
  getFirstAsync<T>(sql: string, values: SqlValue[]): Promise<T | null>
  getAllAsync<T>(sql: string, values: SqlValue[]): Promise<T[]>
}

const queues = new WeakMap<Connection, Promise<unknown>>()

/**
 * Toda escrita passa por aqui, uma por vez: guarda tudo ou nada. Fora da fila, uma escrita entraria
 * na transação de outra e seria desfeita junto com ela. Não chame uma dentro da outra: a de dentro
 * esperaria para sempre.
 *
 * O `withExclusiveTransactionAsync` do expo-sqlite não serve. Ele abre outra conexão, sem a chave do
 * banco cifrado.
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
    // O SQLite pode já ter desfeito tudo, com o disco cheio, por exemplo. Vale o primeiro erro.
    await connection.execAsync('ROLLBACK').catch(() => undefined)
    throw error
  }
}
