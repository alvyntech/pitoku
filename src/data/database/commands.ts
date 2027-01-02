import { isValidKey } from './opening'

/**
 * Entrega a chave como bytes, sem derivar de uma senha: ela já é aleatória. Precisa ser o primeiro
 * comando da conexão. `PRAGMA` não aceita parâmetro, por isso o formato é conferido aqui.
 */
export function keyCommand(key: string): string {
  if (!isValidKey(key)) throw new Error('A chave do banco está fora do formato')
  return `PRAGMA key = "x'${key}'"`
}

export const CIPHER_VERSION = 'PRAGMA cipher_version'

/** Uma transação vazia basta para o SQLite gravar a primeira página, já cifrada. */
export const WRITE_FIRST_PAGE = 'BEGIN IMMEDIATE; COMMIT'

/** Com a chave errada, a primeira leitura falha com “file is not a database”. */
export const PROVE_READ = 'SELECT count(*) FROM sqlite_master'
