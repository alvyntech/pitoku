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

// The key never leaves this device, not even in a backup, and is only read while the screen is unlocked.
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

  // The synchronous version, getRandomBytes, falls back to Math.random with the remote debugger.
  async generateKey() {
    const bytes = await getRandomBytesAsync(32)
    return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
  },

  // Only called with no open connection: closing another handle to the same file drops the SQLite locks.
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

/** The open diary. Kept here until it closes, so that a new attempt to erase can still reach it. */
let opened: Database | null = null

const eraseDeps: erase.EraseDeps = {
  mark: files.mark,
  isMarked: files.isMarked,
  unmark: files.unmark,

  async closeDatabase() {
    if (!opened) return
    // Waits for any write in the queue. Closing in the middle of it would throw.
    await inTransaction(opened, async () => undefined).catch(() => undefined)
    await opened.closeAsync()
    opened = null
  },

  async eraseKey() {
    await SecureStore.deleteItemAsync(KEY_NAME, SECURE_STORE_OPTIONS)
    if ((await deps.loadKey()) !== null) throw new Error('The key is still in the secure store')
  },

  eraseDatabase: () => files.eraseDatabaseFiles(DATABASE_NAME),

  eraseTempFiles: files.eraseTempFiles,
}

/** The erase finished, and the new diary has not opened yet. Also holds for the next attempts. */
let erasedWithoutReopening = false

// First finishes what was left halfway: without the key, the rest would look like a diary that does not open.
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
 * The only way to reach the database. Simultaneous calls share the same opening, so that two keys are
 * never created. After a failure, the next call tries again.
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
 * Records that the family confirmed erasing everything. The next call to `openDatabase` does the erasing
 * and then creates an empty diary. If it rejects, nothing changed.
 */
export async function requestErase(): Promise<void> {
  await erase.requestErase(eraseDeps)
  inProgress = null
}
