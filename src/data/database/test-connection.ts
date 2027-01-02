import { DatabaseSync } from 'node:sqlite'

import type { Conexao } from './connection'

/** Um SQLite de verdade, em memória ou em um arquivo, com a mesma interface do expo-sqlite. Só para testes. */
export function conexaoDeTeste(arquivo = ':memory:'): Conexao & {
  closeAsync(): Promise<void>
} {
  const banco = new DatabaseSync(arquivo, { enableForeignKeyConstraints: false })
  // Sem esperar o disco a cada escrita. Os testes reabrem o arquivo, mas não desligam a máquina, e com o
  // disco ocupado essa espera passava de 1 segundo por escrita e estourava o tempo do teste.
  banco.exec('PRAGMA synchronous = OFF')
  // No aparelho, cada comando termina depois. A espera deixa duas operações se cruzarem aqui também.
  const depois = async <T>(acao: () => T): Promise<T> => {
    await new Promise((seguir) => setImmediate(seguir))
    return acao()
  }
  return {
    execAsync: (sql) => depois(() => banco.exec(sql)),
    runAsync: (sql, valores) =>
      depois(() => ({ changes: Number(banco.prepare(sql).run(...valores).changes) })),
    getFirstAsync: <T>(sql: string, valores: (string | number | null)[]) =>
      depois(() => (banco.prepare(sql).get(...valores) ?? null) as T | null),
    getAllAsync: <T>(sql: string, valores: (string | number | null)[]) =>
      depois(() => banco.prepare(sql).all(...valores) as T[]),
    closeAsync: () => depois(() => banco.close()),
  }
}
