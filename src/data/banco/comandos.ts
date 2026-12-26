import { chaveValida } from './abertura'

/**
 * Entrega a chave como bytes, sem derivar de uma senha: ela já é aleatória. Precisa ser o primeiro
 * comando da conexão. `PRAGMA` não aceita parâmetro, por isso o formato é conferido aqui.
 */
export function comandoDaChave(chave: string): string {
  if (!chaveValida(chave)) throw new Error('A chave do banco está fora do formato')
  return `PRAGMA key = "x'${chave}'"`
}

export const VERSAO_DA_CIFRA = 'PRAGMA cipher_version'

/** Uma transação vazia basta para o SQLite gravar a primeira página, já cifrada. */
export const GRAVAR_PRIMEIRA_PAGINA = 'BEGIN IMMEDIATE; COMMIT'

/** Com a chave errada, a primeira leitura falha com “file is not a database”. */
export const PROVAR_LEITURA = 'SELECT count(*) FROM sqlite_master'
