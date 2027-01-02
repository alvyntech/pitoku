import { inTransaction, type Connection, type SqlValue } from '../database/connection'

/** De onde vêm os ids e a hora. Entra por parâmetro para os testes terem valores fixos. */
export interface Runtime {
  newId(): string
  now(): Date
}

/** Um comando que precisa achar uma linha. Se não achar, nada muda e quem chamou fica sabendo. */
export function writeOne(
  connection: Connection,
  sql: string,
  values: SqlValue[],
  /** O que precisa mudar junto, na mesma transação. */
  also?: () => Promise<unknown>,
): Promise<void> {
  return inTransaction(connection, async () => {
    const { changes } = await connection.runAsync(sql, values)
    if (changes !== 1) throw new Error('Nada foi guardado: o item não existe mais')
    await also?.()
  })
}
