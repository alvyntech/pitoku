/**
 * A ordem de abrir o banco cifrado e o que fazer quando algo falta. Não importa Expo: o cofre, o
 * arquivo e o SQLite entram por parâmetro, para testar cada caso sem aparelho.
 *
 * Nada aqui apaga ou substitui uma chave ou um banco. Veja docs/adr/0005-chave-e-backup-do-banco.md.
 */

export type FileState = 'missing' | 'encrypted' | 'unencrypted'

export type OpenFailure =
  /** O app foi compilado sem o SQLCipher, ou o banco que ele acabou de criar saiu legível. */
  | 'unencrypted'
  /** Já havia no aparelho um arquivo do diário legível, sem cifra. */
  | 'readable-file'
  /** O cofre do aparelho deu erro ao ler ou ao guardar a chave. */
  | 'secure-store-unavailable'
  /** Há um diário no aparelho, e o cofre respondeu que não tem a chave. */
  | 'missing-key'
  /** Não deu para ler, criar ou abrir o arquivo, ou a chave guardada não serve para ele. */
  | 'unreadable-database'
  /** A chave abriu o diário, mas não deu para levá-lo ao formato desta versão. Nada mudou nele. */
  | 'update-failed'
  /** O diário foi guardado por uma versão mais nova do app, que esta não sabe ler. */
  | 'newer-database'
  /** A família pediu para apagar tudo, e uma parte ainda está no aparelho. */
  | 'erase-incomplete'

/**
 * Em quais falhas a tela oferece trazer uma cópia ou começar de novo, que apagam o diário que não abre.
 * Só onde esperar ou atualizar o app não resolve. O cofre pode voltar a responder, por exemplo.
 */
const CAN_START_OVER: Record<OpenFailure, boolean> = {
  'missing-key': true,
  'unreadable-database': true,
  'readable-file': true,
  'secure-store-unavailable': false,
  // O arquivo abre. Uma versão corrigida do app ainda pode ler tudo.
  'update-failed': false,
  'newer-database': false,
  unencrypted: false,
  'erase-incomplete': false,
}

export const canStartOver = (failure: OpenFailure): boolean => CAN_START_OVER[failure]

export type OpenResult<Connection> =
  | { type: 'open'; database: Connection }
  | {
      type: 'failure'
      failure: OpenFailure
      /** Tudo foi apagado, a pedido da família, e o que não abriu foi o diário novo. */
      afterErase?: boolean
    }

export interface DatabaseDeps<Connection> {
  /** Resposta de `PRAGMA cipher_version`, sem tocar no arquivo do diário. */
  cipherVersion(): Promise<string | null>
  /** `null` só quando o cofre respondeu e não há chave. Erro de leitura rejeita. */
  loadKey(): Promise<string | null>
  saveKey(key: string): Promise<void>
  /** 32 bytes aleatórios em hexadecimal. */
  generateKey(): Promise<string>
  fileState(): Promise<FileState>
  /** Cria o arquivo já cifrado e fecha a conexão. */
  createDatabase(key: string): Promise<void>
  /** Abre e lê uma tabela interna, para provar que a chave serve. */
  openDatabase(key: string): Promise<Connection>
  /** Aplica as migrações que faltam. Cada uma entra inteira ou não entra. */
  migrateDatabase(database: Connection): Promise<'ready' | 'newer'>
  closeDatabase(database: Connection): Promise<void>
}

type Step = 'open' | 'create-database' | 'create-key-and-database' | OpenFailure

/** O que fazer com o que foi encontrado no aparelho. */
export function decideStep(hasKey: boolean, file: FileState): Step {
  if (file === 'unencrypted') return 'readable-file'
  if (file === 'encrypted') return hasKey ? 'open' : 'missing-key'
  return hasKey ? 'create-database' : 'create-key-and-database'
}

const VALID_KEY = /^[0-9a-f]{64}$/

export function isValidKey(key: string): boolean {
  return VALID_KEY.test(key)
}

class OpenError extends Error {
  constructor(readonly failure: OpenFailure) {
    super(failure)
  }
}

// O erro original não segue adiante: a mensagem do SQLite pode trazer o comando com a chave.
async function attempt<T>(failure: OpenFailure, action: () => Promise<T>): Promise<T> {
  try {
    return await action()
  } catch {
    throw new OpenError(failure)
  }
}

export async function openEncryptedDatabase<Connection>(
  deps: DatabaseDeps<Connection>,
): Promise<OpenResult<Connection>> {
  try {
    return { type: 'open', database: await open(deps) }
  } catch (error) {
    if (error instanceof OpenError) return { type: 'failure', failure: error.failure }
    throw error
  }
}

async function open<Connection>(deps: DatabaseDeps<Connection>): Promise<Connection> {
  // Vem antes de tudo: sem o SQLCipher, `PRAGMA key` não faz nada e não dá erro.
  const version = await attempt('unencrypted', () => deps.cipherVersion())
  if (!version) throw new OpenError('unencrypted')

  let key = await attempt('secure-store-unavailable', () => deps.loadKey())
  const file = await attempt('unreadable-database', () => deps.fileState())

  const step = decideStep(key !== null, file)
  switch (step) {
    case 'open':
      break
    case 'create-key-and-database':
      key = await createKey(deps)
      await createDatabase(deps, key)
      break
    case 'create-database':
      await createDatabase(deps, checkKey(key))
      break
    default:
      throw new OpenError(step)
  }

  const databaseKey = checkKey(key)
  const database = await attempt('unreadable-database', () => deps.openDatabase(databaseKey))
  return migrateOrClose(deps, database)
}

// Fecha se não der certo: a próxima tentativa volta a ler o arquivo, e isso pede nenhuma conexão.
async function migrateOrClose<Connection>(
  deps: DatabaseDeps<Connection>,
  database: Connection,
): Promise<Connection> {
  try {
    const result = await attempt('update-failed', () => deps.migrateDatabase(database))
    if (result === 'newer') throw new OpenError('newer-database')
    return database
  } catch (error) {
    await deps.closeDatabase(database).catch(() => undefined)
    throw error
  }
}

function checkKey(key: string | null): string {
  if (key === null || !isValidKey(key)) throw new OpenError('unreadable-database')
  return key
}

// Relê antes de criar o banco. No Android, o expo-secure-store não avisa quando a gravação falha,
// e um diário cifrado com uma chave que não foi guardada estaria perdido na próxima abertura.
function createKey<Connection>(deps: DatabaseDeps<Connection>): Promise<string> {
  return attempt('secure-store-unavailable', async () => {
    const newKey = await deps.generateKey()
    if (!isValidKey(newKey)) throw new Error('chave fora do formato')
    await deps.saveKey(newKey)
    if ((await deps.loadKey()) !== newKey) throw new Error('o cofre não guardou a chave')
    return newKey
  })
}

async function createDatabase<Connection>(
  deps: DatabaseDeps<Connection>,
  key: string,
): Promise<void> {
  await attempt('unreadable-database', () => deps.createDatabase(key))
  // A prova de que cifrou vem do próprio arquivo, antes do primeiro registro.
  const file = await attempt('unreadable-database', () => deps.fileState())
  if (file !== 'encrypted') throw new OpenError('unencrypted')
}
