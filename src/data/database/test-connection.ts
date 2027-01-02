import { DatabaseSync } from 'node:sqlite'

import type { Connection } from './connection'

/** Um SQLite de verdade, em memória ou em um arquivo, com a mesma interface do expo-sqlite. Só para testes. */
export function testConnection(file = ':memory:'): Connection & {
  closeAsync(): Promise<void>
} {
  const database = new DatabaseSync(file, { enableForeignKeyConstraints: false })
  // Sem esperar o disco a cada escrita. Os testes reabrem o arquivo, mas não desligam a máquina, e com o
  // disco ocupado essa espera passava de 1 segundo por escrita e estourava o tempo do teste.
  database.exec('PRAGMA synchronous = OFF')
  // No aparelho, cada comando termina depois. A espera deixa duas operações se cruzarem aqui também.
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
