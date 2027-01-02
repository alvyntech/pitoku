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

// Só junta peças prontas: scrypt e AES-256-GCM, do OpenSSL. Nenhuma conta de cifra é feita aqui.
// Nos testes, a biblioteca é o `node:crypto`, que tem a mesma interface e o mesmo OpenSSL.

// Só carrega ao usar: o app abre sem esperar por ela.
const library = () => import('react-native-quick-crypto')

const CIPHER = 'aes-256-gcm'
const OPTIONS = { authTagLength: AUTH_TAG_SIZE }

/** Roda fora da linha do JavaScript: a tela continua respondendo. */
async function deriveKey(
  password: string,
  salt: Uint8Array,
  { log2N, r, p }: Cost,
): Promise<Uint8Array> {
  const { scrypt } = await library()
  const N = 2 ** log2N
  // A conta usa 128 * N * r bytes e mais um pouco. O dobro só evita esbarrar no limite da biblioteca.
  const maxmem = 2 * 128 * N * r
  return new Promise((resolve, reject) => {
    scrypt(preparePassword(password), salt, 32, { N, r, p, maxmem }, (error, key) => {
      if (error || !key) reject(error ?? new Error('O scrypt não devolveu a chave'))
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

/** Sal e vetor novos a cada cópia: duas cópias iguais, com a mesma senha, saem diferentes. */
export async function close(content: Uint8Array, password: string): Promise<Uint8Array> {
  const { createCipheriv, randomBytes } = await library()
  const salt = new Uint8Array(randomBytes(SALT_SIZE))
  const iv = new Uint8Array(randomBytes(IV_SIZE))
  const key = await deriveKey(password, salt, CURRENT_COST)
  // No GCM, o conteúdo cifrado tem o tamanho do original.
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
    // É aqui que o selo é conferido. Antes disso, o que foi decifrado não vale nada.
    return join([content, cipher.final()])
  } catch {
    throw new InvalidBackupError('wont-open')
  }
}
