/**
 * The order for opening the encrypted database and what to do when something is missing. It does not
 * import Expo: the secure store, the file and SQLite come in as parameters, to test each case without
 * a device.
 *
 * Nothing here erases or replaces a key or a database. See docs/adr/0005-chave-e-backup-do-banco.md.
 */

export type FileState = 'missing' | 'encrypted' | 'unencrypted'

export type OpenFailure =
  /** The app was built without SQLCipher, or the database it just created came out readable. */
  | 'unencrypted'
  /** The device already had a readable, unencrypted diary file. */
  | 'readable-file'
  /** The device secure store failed when reading or saving the key. */
  | 'secure-store-unavailable'
  /** There is a diary on the device, and the secure store answered that it does not have the key. */
  | 'missing-key'
  /** The file could not be read, created or opened, or the saved key does not fit it. */
  | 'unreadable-database'
  /** The key opened the diary, but updating it to the format of this version failed. Nothing changed. */
  | 'update-failed'
  /** The diary was saved by a newer version of the app, which this one cannot read. */
  | 'newer-database'
  /** The family asked to erase everything, and part of it is still on the device. */
  | 'erase-incomplete'

/**
 * The failures where the screen offers to restore a backup or start over, which erase the diary that does
 * not open. Only where waiting or updating the app does not help. The secure store may answer again, for
 * example.
 */
const CAN_START_OVER: Record<OpenFailure, boolean> = {
  'missing-key': true,
  'unreadable-database': true,
  'readable-file': true,
  'secure-store-unavailable': false,
  // The file opens. A fixed version of the app may still read everything.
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
      /** Everything was erased, at the family’s request, and what did not open was the new diary. */
      afterErase?: boolean
    }

export interface DatabaseDeps<Connection> {
  /** The answer to `PRAGMA cipher_version`, without touching the diary file. */
  cipherVersion(): Promise<string | null>
  /** `null` only when the secure store answered and there is no key. A read error rejects. */
  loadKey(): Promise<string | null>
  saveKey(key: string): Promise<void>
  /** 32 random bytes in hexadecimal. */
  generateKey(): Promise<string>
  fileState(): Promise<FileState>
  /** Creates the file already encrypted and closes the connection. */
  createDatabase(key: string): Promise<void>
  /** Opens and reads an internal table, to prove that the key fits. */
  openDatabase(key: string): Promise<Connection>
  /** Applies the missing migrations. Each one goes in whole or not at all. */
  migrateDatabase(database: Connection): Promise<'ready' | 'newer'>
  closeDatabase(database: Connection): Promise<void>
}

type Step = 'open' | 'create-database' | 'create-key-and-database' | OpenFailure

/** What to do with what was found on the device. */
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

// The original error goes no further: the SQLite message may carry the command with the key.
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
  // Comes before everything: without SQLCipher, `PRAGMA key` does nothing and throws no error.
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

// Closes if it fails: the next attempt reads the file again, and that requires no open connection.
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

// Reads it back before creating the database. On Android, expo-secure-store does not report a failed
// write, and a diary encrypted with a key that was not saved would be lost on the next opening.
function createKey<Connection>(deps: DatabaseDeps<Connection>): Promise<string> {
  return attempt('secure-store-unavailable', async () => {
    const newKey = await deps.generateKey()
    if (!isValidKey(newKey)) throw new Error('the key has the wrong format')
    await deps.saveKey(newKey)
    if ((await deps.loadKey()) !== newKey) throw new Error('the secure store did not save the key')
    return newKey
  })
}

async function createDatabase<Connection>(
  deps: DatabaseDeps<Connection>,
  key: string,
): Promise<void> {
  await attempt('unreadable-database', () => deps.createDatabase(key))
  // The proof that it was encrypted comes from the file itself, before the first entry.
  const file = await attempt('unreadable-database', () => deps.fileState())
  if (file !== 'encrypted') throw new OpenError('unencrypted')
}
