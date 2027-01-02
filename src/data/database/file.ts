import type { FileState } from './opening'

/** Todo banco SQLite sem cifra começa com estes 16 bytes. No SQLCipher, eles são o sal, aleatório. */
const UNENCRYPTED_HEAD = 'SQLite format 3\0'

export const HEAD_SIZE = UNENCRYPTED_HEAD.length

/** Recebe os primeiros bytes do arquivo, ou `null` se ele não existe. */
export function stateFromHead(head: Uint8Array | null): FileState {
  // O SQLite cria o arquivo vazio ao abrir. Se o app fechou nessa hora, ainda não há diário.
  if (head === null || head.length === 0) return 'missing'
  return String.fromCharCode(...head) === UNENCRYPTED_HEAD ? 'unencrypted' : 'encrypted'
}
