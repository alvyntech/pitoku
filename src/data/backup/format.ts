import { InvalidBackupError } from '@/domain/backup'

// O arquivo .pitoku, byte a byte. Está descrito em docs/adr/0008-formato-da-copia-cifrada.md.
// Uma cópia guardada hoje precisa abrir daqui a anos: não mude o que já foi publicado. Para mudar,
// aumente o FORMATO e continue lendo os anteriores.
//
//   0  6  “PITOKU”
//   6  1  versão do formato
//   7  1  custo do scrypt, em log2 de N
//   8  1  r do scrypt
//   9  1  p do scrypt
//  10 16  sal
//  26 12  vetor inicial do AES-GCM
//  38  4  tamanho do conteúdo cifrado, com o byte maior primeiro
//  42  …  conteúdo cifrado, e no fim os 16 bytes que provam que nada mudou

const MAGIC = 'PITOKU'
export const FORMAT = 1
export const SALT_SIZE = 16
export const IV_SIZE = 12
export const AUTH_TAG_SIZE = 16
export const HEADER_SIZE = 42

export type Cost = { log2N: number; r: number; p: number }

/**
 * 64 MiB de memória, duas vezes. É uma das combinações que a OWASP recomenda para o scrypt. O custo vai
 * no arquivo: aumentar aqui não impede abrir as cópias antigas.
 */
export const CURRENT_COST: Cost = { log2N: 16, r: 8, p: 2 }

export type Header = { cost: Cost; salt: Uint8Array; iv: Uint8Array; size: number }

/**
 * O cabeçalho só é provado depois de gastar o custo que ele mesmo pede. Este limite impede que um arquivo
 * alterado peça gigabytes de memória: cabem até 256 MiB, quatro vezes o custo atual.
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

/** Confere tudo o que dá para saber sem a senha. */
export function parseHeader(file: Uint8Array): Header {
  if (String.fromCharCode(...file.subarray(0, 6)) !== MAGIC) {
    throw new InvalidBackupError('not-a-backup')
  }
  const format = file[6]
  // Antes do resto: em um formato novo, os outros bytes podem querer dizer outra coisa.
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
