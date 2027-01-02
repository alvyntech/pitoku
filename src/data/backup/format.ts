import { InvalidBackupError } from '@/domain/backup'

// The .pitoku file, byte by byte. It is described in docs/adr/0008-formato-da-copia-cifrada.md.
// From the first invited family on, a saved backup must still open years later: do not change what was
// already published. To change it, increase `FORMAT` and keep reading the previous ones.
//
//   0  6  “PITOKU”
//   6  1  format version
//   7  1  scrypt cost, as log2 of N
//   8  1  scrypt r
//   9  1  scrypt p
//  10 16  salt
//  26 12  AES-GCM initialization vector
//  38  4  size of the encrypted content, most significant byte first
//  42  …  encrypted content, ending with the 16 bytes that prove nothing changed
const MAGIC = 'PITOKU'
export const FORMAT = 1
export const SALT_SIZE = 16
export const IV_SIZE = 12
export const AUTH_TAG_SIZE = 16
export const HEADER_SIZE = 42

export type Cost = { log2N: number; r: number; p: number }

/**
 * 64 MiB of memory, twice. It is one of the combinations OWASP recommends for scrypt. The cost goes in
 * the file: raising it here does not stop old backups from opening.
 */
export const CURRENT_COST: Cost = { log2N: 16, r: 8, p: 2 }

export type Header = { cost: Cost; salt: Uint8Array; iv: Uint8Array; size: number }

/**
 * The header is only proven after spending the cost it asks for itself. This limit keeps a tampered file
 * from asking for gigabytes of memory: up to 256 MiB fit, four times the current cost.
 */
function isAcceptedCost({ log2N, r, p }: Cost): boolean {
  return log2N >= 14 && log2N <= 18 && r === 8 && p >= 1 && p <= 4
}

export function writeHeader({ cost, salt, iv, size }: Header): Uint8Array {
  const bytes = new Uint8Array(HEADER_SIZE)
  bytes.set([...MAGIC].map((letter) => letter.charCodeAt(0)))
  bytes.set([FORMAT, cost.log2N, cost.r, cost.p], 6)
  bytes.set(salt, 10)
  bytes.set(iv, 26)
  new DataView(bytes.buffer).setUint32(38, size)
  return bytes
}

/** Checks everything that can be known without the password. */
export function parseHeader(file: Uint8Array): Header {
  if (String.fromCharCode(...file.subarray(0, 6)) !== MAGIC) {
    throw new InvalidBackupError('not-a-backup')
  }
  const format = file[6]
  // Before the rest: in a new format, the other bytes may mean something else.
  if (format !== undefined && format > FORMAT) throw new InvalidBackupError('newer')
  if (file.length < HEADER_SIZE) throw new InvalidBackupError('incomplete')

  const view = new DataView(file.buffer, file.byteOffset, file.byteLength)
  const size = view.getUint32(38)
  const expected = HEADER_SIZE + size + AUTH_TAG_SIZE
  if (file.length < expected) throw new InvalidBackupError('incomplete')

  const cost = { log2N: view.getUint8(7), r: view.getUint8(8), p: view.getUint8(9) }
  if (format !== FORMAT || file.length !== expected || !isAcceptedCost(cost)) {
    throw new InvalidBackupError('damaged')
  }
  return { cost, salt: file.slice(10, 26), iv: file.slice(26, 38), size }
}
