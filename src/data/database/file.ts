import type { FileState } from './opening'

/** Every unencrypted SQLite database starts with these 16 bytes. In SQLCipher they are the random salt. */
const UNENCRYPTED_HEAD = 'SQLite format 3\0'

export const HEAD_SIZE = UNENCRYPTED_HEAD.length

/** Takes the first bytes of the file, or `null` if it does not exist. */
export function stateFromHead(head: Uint8Array | null): FileState {
  // SQLite creates an empty file when opening. If the app closed at that moment, there is no diary yet.
  if (head === null || head.length === 0) return 'missing'
  return String.fromCharCode(...head) === UNENCRYPTED_HEAD ? 'unencrypted' : 'encrypted'
}
