import { inTransaction, type Connection } from './connection'
import { MIGRATIONS } from './migrations'

/**
 * Leva o banco até a versão deste app. A versão fica em `PRAGMA user_version`, e cada migração entra
 * inteira ou não entra. Um banco feito por um app mais novo volta sem mudança nenhuma.
 */
export async function migrate(
  connection: Connection,
  migrations: readonly string[] = MIGRATIONS,
): Promise<'ready' | 'newer'> {
  const version = await readPragma(connection, 'user_version')
  if (version > migrations.length) return 'newer'

  // Com as chaves estrangeiras ligadas, refazer uma tabela apagaria em cascata o que aponta para ela.
  // Dentro da transação este PRAGMA não tem efeito, por isso vem antes.
  await connection.execAsync('PRAGMA foreign_keys = OFF')
  for (const [index, sql] of migrations.entries()) {
    if (index < version) continue
    await inTransaction(connection, async () => {
      await connection.execAsync(sql)
      if (await connection.getFirstAsync('PRAGMA foreign_key_check', [])) {
        throw new Error(`A migração ${index + 1} deixou uma linha apontando para nada`)
      }
      await connection.execAsync(`PRAGMA user_version = ${index + 1}`)
    })
  }

  await connection.execAsync('PRAGMA foreign_keys = ON')
  if ((await readPragma(connection, 'foreign_keys')) !== 1) {
    throw new Error('O SQLite não ligou as chaves estrangeiras')
  }
  return 'ready'
}

async function readPragma(
  connection: Connection,
  name: 'user_version' | 'foreign_keys',
): Promise<number> {
  const row = await connection.getFirstAsync<Record<string, number>>(`PRAGMA ${name}`, [])
  const value = row?.[name]
  if (value === undefined) throw new Error(`O SQLite não respondeu a ${name}`)
  return value
}
