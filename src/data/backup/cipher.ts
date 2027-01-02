import type { Buffer } from 'react-native-quick-crypto'

import { InvalidBackupError, preparePassword } from '@/domain/backup'
import {
  CURRENT_COST,
  writeHeader,
  parseHeader,
  HEADER_SIZE,
  SALT_SIZE,
  AUTH_TAG_SIZE,
  IV_SIZE,
  type Cost,
} from './format'

// Only puts ready-made parts together: scrypt and AES-256-GCM, from OpenSSL. No cipher math is done here.
// In the tests the library is `node:crypto`, which has the same interface and the same OpenSSL.

// Loaded only on use: the app opens without waiting for it.
const library = () => import('react-native-quick-crypto')

const CIPHER = 'aes-256-gcm'
const OPTIONS = { authTagLength: AUTH_TAG_SIZE }

/** Runs off the JavaScript thread: the screen stays responsive. */
async function deriveKey(
  password: string,
  salt: Uint8Array,
  { log2N, r, p }: Cost,
): Promise<Uint8Array> {
  const { scrypt } = await library()
  const N = 2 ** log2N
  // The computation uses 128 * N * r bytes and a little more. Doubling it only avoids the library limit.
  const maxmem = 2 * 128 * N * r
  return new Promise((resolve, reject) => {
    scrypt(preparePassword(password), salt, 32, { N, r, p, maxmem }, (error, key) => {
      if (error || !key) reject(error ?? new Error('scrypt did not return the key'))
      else resolve(key)
    })
  })
}

function join(parts: Uint8Array[]): Uint8Array {
  const all = new Uint8Array(parts.reduce((total, { length }) => total + length, 0))
  let offset = 0
  for (const part of parts) {
    all.set(part, offset)
    offset += part.length
  }
  return all
}

/** New salt and IV for every backup: two equal backups, with the same password, come out different. */
export async function close(content: Uint8Array, password: string): Promise<Uint8Array> {
  const { createCipheriv, randomBytes } = await library()
  const salt = new Uint8Array(randomBytes(SALT_SIZE))
  const iv = new Uint8Array(randomBytes(IV_SIZE))
  const key = await deriveKey(password, salt, CURRENT_COST)
  // In GCM, the encrypted content has the same size as the original.
  const header = writeHeader({
    cost: CURRENT_COST,
    salt,
    iv,
    size: content.length,
  })

  const cipher = createCipheriv(CIPHER, key, iv, OPTIONS)
  cipher.setAAD(header as Buffer)
  const encrypted = join([cipher.update(content), cipher.final()])
  return join([header, encrypted, cipher.getAuthTag()])
}

export async function open(file: Uint8Array, password: string): Promise<Uint8Array> {
  const { cost, salt, iv, size } = parseHeader(file)
  const { createDecipheriv } = await library()
  const key = await deriveKey(password, salt, cost)
  const end = HEADER_SIZE + size

  const cipher = createDecipheriv(CIPHER, key, iv, OPTIONS)
  cipher.setAAD(file.slice(0, HEADER_SIZE) as Buffer)
  cipher.setAuthTag(file.slice(end) as Buffer)
  const content = cipher.update(file.slice(HEADER_SIZE, end))
  try {
    // This is where the auth tag is checked. Before that, the decrypted content cannot be trusted.
    return join([content, cipher.final()])
  } catch {
    throw new InvalidBackupError('wont-open')
  }
}
