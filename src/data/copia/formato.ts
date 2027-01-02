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

const MARCA = 'PITOKU'
export const FORMATO = 1
export const TAMANHO_DO_SAL = 16
export const TAMANHO_DO_VETOR = 12
export const TAMANHO_DO_SELO = 16
export const TAMANHO_DO_CABECALHO = 42

export type Custo = { log2N: number; r: number; p: number }

/**
 * 64 MiB de memória, duas vezes. É uma das combinações que a OWASP recomenda para o scrypt. O custo vai
 * no arquivo: aumentar aqui não impede abrir as cópias antigas.
 */
export const CUSTO_ATUAL: Custo = { log2N: 16, r: 8, p: 2 }

export type Cabecalho = { custo: Custo; sal: Uint8Array; vetor: Uint8Array; tamanho: number }

/**
 * O cabeçalho só é provado depois de gastar o custo que ele mesmo pede. Este limite impede que um arquivo
 * alterado peça gigabytes de memória: cabem até 256 MiB, quatro vezes o custo atual.
 */
function custoAceito({ log2N, r, p }: Custo): boolean {
  return log2N >= 14 && log2N <= 18 && r === 8 && p >= 1 && p <= 4
}

export function escreverCabecalho({ custo, sal, vetor, tamanho }: Cabecalho): Uint8Array {
  const bytes = new Uint8Array(TAMANHO_DO_CABECALHO)
  bytes.set([...MARCA].map((letra) => letra.charCodeAt(0)))
  bytes.set([FORMATO, custo.log2N, custo.r, custo.p], 6)
  bytes.set(sal, 10)
  bytes.set(vetor, 26)
  new DataView(bytes.buffer).setUint32(38, tamanho)
  return bytes
}

/** Confere tudo o que dá para saber sem a senha. */
export function lerCabecalho(arquivo: Uint8Array): Cabecalho {
  if (String.fromCharCode(...arquivo.subarray(0, 6)) !== MARCA) {
    throw new InvalidBackupError('not-a-backup')
  }
  const formato = arquivo[6]
  // Antes do resto: em um formato novo, os outros bytes podem querer dizer outra coisa.
  if (formato !== undefined && formato > FORMATO) throw new InvalidBackupError('newer')
  if (arquivo.length < TAMANHO_DO_CABECALHO) throw new InvalidBackupError('incomplete')

  const vista = new DataView(arquivo.buffer, arquivo.byteOffset, arquivo.byteLength)
  const tamanho = vista.getUint32(38)
  const esperado = TAMANHO_DO_CABECALHO + tamanho + TAMANHO_DO_SELO
  if (arquivo.length < esperado) throw new InvalidBackupError('incomplete')

  const custo = { log2N: vista.getUint8(7), r: vista.getUint8(8), p: vista.getUint8(9) }
  if (formato !== FORMATO || arquivo.length !== esperado || !custoAceito(custo)) {
    throw new InvalidBackupError('damaged')
  }
  return { custo, sal: arquivo.slice(10, 26), vetor: arquivo.slice(26, 38), tamanho }
}
