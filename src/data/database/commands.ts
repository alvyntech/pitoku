import { isValidKey } from './opening'

/**
 * Delivers the key as bytes, without deriving it from a password: it is already random. It must be the
 * first command on the connection. `PRAGMA` takes no parameters, so the format is checked here.
 */
export function keyCommand(key: string): string {
  if (!isValidKey(key)) throw new Error('The database key has the wrong format')
  return `PRAGMA key = "x'${key}'"`
}

export const CIPHER_VERSION = 'PRAGMA cipher_version'

/** An empty transaction is enough for SQLite to write the first page, already encrypted. */
export const WRITE_FIRST_PAGE = 'BEGIN IMMEDIATE; COMMIT'

/** With the wrong key, the first read fails with “file is not a database”. */
export const PROVE_READ = 'SELECT count(*) FROM sqlite_master'
