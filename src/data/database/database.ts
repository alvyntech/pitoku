import { getRandomBytesAsync } from 'expo-crypto'
import { File, FileMode } from 'expo-file-system'
import * as SecureStore from 'expo-secure-store'
import { defaultDatabaseDirectory, openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite'

import * as erase from '../erase/erase'
import * as files from '../erase/files'
import { openEncryptedDatabase, type OpenResult, type DatabaseDeps } from './opening'
import { stateFromHead, HEAD_SIZE } from './file'
import { keyCommand, WRITE_FIRST_PAGE, PROVE_READ, CIPHER_VERSION } from './commands'
import { inTransaction } from './connection'
import { migrate } from './migrate'

export type Database = SQLiteDatabase

const DATABASE_NAME = 'pitoku.db'
const KEY_NAME = 'pitoku.database-key'

// A chave não sai deste aparelho, nem em backup, e só é lida com a tela desbloqueada.
const SECURE_STORE_OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
}

async function openWith(key: string): Promise<Database> {
  const database = await openDatabaseAsync(DATABASE_NAME)
  try {
    await database.execAsync(keyCommand(key))
    await database.getFirstAsync(PROVE_READ)
    return database
  } catch (error) {
    await database.closeAsync()
    throw error
  }
}

const deps: DatabaseDeps<Database> = {
  async cipherVersion() {
    const memory = await openDatabaseAsync(':memory:')
    try {
      const row = await memory.getFirstAsync<{ cipher_version: string }>(CIPHER_VERSION)
      return row?.cipher_version ?? null
    } finally {
      await memory.closeAsync()
    }
  },

  loadKey: () => SecureStore.getItemAsync(KEY_NAME, SECURE_STORE_OPTIONS),

  saveKey: (key) => SecureStore.setItemAsync(KEY_NAME, key, SECURE_STORE_OPTIONS),

  // A versão síncrona, getRandomBytes, cai em Math.random com o depurador remoto.
  async generateKey() {
    const bytes = await getRandomBytesAsync(32)
    return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
  },

  // Só é chamada sem conexão aberta: fechar outro acesso ao mesmo arquivo solta as travas do SQLite.
  async fileState() {
    const file = new File(`file://${defaultDatabaseDirectory}`, DATABASE_NAME)
    if (!file.exists) return stateFromHead(null)
    const reader = file.open(FileMode.ReadOnly)
    try {
      return stateFromHead(await reader.readBytes(HEAD_SIZE))
    } finally {
      reader.close()
    }
  },

  async createDatabase(key) {
    const database = await openWith(key)
    try {
      await database.execAsync(WRITE_FIRST_PAGE)
    } finally {
      await database.closeAsync()
    }
  },

  openDatabase: openWith,

  migrateDatabase: (database) => migrate(database),

  closeDatabase: (database) => database.closeAsync(),
}

/** O diário aberto. Fica aqui até fechar, para que uma nova tentativa de apagar ainda o alcance. */
let opened: Database | null = null

const eraseDeps: erase.EraseDeps = {
  mark: files.mark,
  isMarked: files.isMarked,
  unmark: files.unmark,

  async closeDatabase() {
    if (!opened) return
    // Espera a escrita que estiver na fila. Fechar no meio dela daria erro.
    await inTransaction(opened, async () => undefined).catch(() => undefined)
    await opened.closeAsync()
    opened = null
  },

  async eraseKey() {
    await SecureStore.deleteItemAsync(KEY_NAME, SECURE_STORE_OPTIONS)
    if ((await deps.loadKey()) !== null) throw new Error('A chave continua no cofre')
  },

  eraseDatabase: () => files.eraseDatabaseFiles(DATABASE_NAME),

  eraseTempFiles: files.eraseTempFiles,
}

/** O apagamento terminou, e o diário novo ainda não abriu. Vale também nas próximas tentativas. */
let erasedWithoutReopening = false

// Termina antes o que ficou pela metade: sem a chave, o resto pareceria um diário que não abre.
async function open(): Promise<OpenResult<Database>> {
  const outcome = await erase.finishErase(eraseDeps)
  if (outcome === 'leftover') return { type: 'failure', failure: 'erase-incomplete' }
  if (outcome === 'erased') erasedWithoutReopening = true

  const opening = await openEncryptedDatabase(deps)
  if (opening.type === 'failure') return { ...opening, afterErase: erasedWithoutReopening }
  opened = opening.database
  erasedWithoutReopening = false
  return opening
}

let inProgress: Promise<OpenResult<Database>> | null = null

/**
 * O único jeito de chegar ao banco. Chamadas ao mesmo tempo dividem a mesma abertura, para não
 * criar duas chaves. Depois de uma falha, a próxima chamada tenta de novo.
 */
export function openDatabase(): Promise<OpenResult<Database>> {
  inProgress ??= open().then(
    (opening) => {
      if (opening.type === 'failure') inProgress = null
      return opening
    },
    (error: unknown) => {
      inProgress = null
      throw error
    },
  )
  return inProgress
}

/**
 * Registra que a família confirmou apagar tudo. Quem apaga é a próxima chamada de `openDatabase`, que
 * depois cria um diário vazio. Se rejeitar, nada mudou.
 */
export async function requestErase(): Promise<void> {
  await erase.requestErase(eraseDeps)
  inProgress = null
}
