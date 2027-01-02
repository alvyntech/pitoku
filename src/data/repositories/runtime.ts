import { emTransacao, type Conexao, type Valor } from '../database/connection'

/** De onde vêm os ids e a hora. Entra por parâmetro para os testes terem valores fixos. */
export interface Origem {
  novoId(): string
  agora(): Date
}

/** Um comando que precisa achar uma linha. Se não achar, nada muda e quem chamou fica sabendo. */
export function escreverUma(
  conexao: Conexao,
  sql: string,
  valores: Valor[],
  /** O que precisa mudar junto, na mesma transação. */
  tambem?: () => Promise<unknown>,
): Promise<void> {
  return emTransacao(conexao, async () => {
    const { changes } = await conexao.runAsync(sql, valores)
    if (changes !== 1) throw new Error('Nada foi guardado: o item não existe mais')
    await tambem?.()
  })
}
