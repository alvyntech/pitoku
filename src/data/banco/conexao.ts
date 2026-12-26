export type Valor = string | number | null

/** A parte do `SQLiteDatabase` que as migrações e os repositórios usam. Nos testes, é o SQLite do Node. */
export interface Conexao {
  execAsync(sql: string): Promise<void>
  runAsync(sql: string, valores: Valor[]): Promise<{ changes: number }>
  getFirstAsync<T>(sql: string, valores: Valor[]): Promise<T | null>
  getAllAsync<T>(sql: string, valores: Valor[]): Promise<T[]>
}

const filas = new WeakMap<Conexao, Promise<unknown>>()

/**
 * Toda escrita passa por aqui, uma por vez: guarda tudo ou nada. Fora da fila, uma escrita entraria
 * na transação de outra e seria desfeita junto com ela. Não chame uma dentro da outra: a de dentro
 * esperaria para sempre.
 *
 * O `withExclusiveTransactionAsync` do expo-sqlite não serve. Ele abre outra conexão, sem a chave do
 * banco cifrado.
 */
export function emTransacao<T>(conexao: Conexao, tarefa: () => Promise<T>): Promise<T> {
  const anterior = filas.get(conexao) ?? Promise.resolve()
  const atual = anterior.then(() => executar(conexao, tarefa))
  filas.set(
    conexao,
    atual.catch(() => undefined),
  )
  return atual
}

async function executar<T>(conexao: Conexao, tarefa: () => Promise<T>): Promise<T> {
  await conexao.execAsync('BEGIN IMMEDIATE')
  try {
    const resultado = await tarefa()
    await conexao.execAsync('COMMIT')
    return resultado
  } catch (erro) {
    // O SQLite pode já ter desfeito tudo, com o disco cheio, por exemplo. Vale o primeiro erro.
    await conexao.execAsync('ROLLBACK').catch(() => undefined)
    throw erro
  }
}
