import { dateOf } from './date'
import { InvalidDataError } from './invalid-data'

// The rules of the encrypted backup. The file format and the encryption are in src/data/backup.

/** Anyone who has the file can try passwords freely. Length is what slows them down the most. */
export const MIN_PASSWORD_LENGTH = 10

export type PasswordProblem = 'short' | 'mismatch'

/** Checks the password of a new backup. It is typed twice because there is no way to recover it. */
export function checkNewPassword(password: string, repeated: string): PasswordProblem | null {
  if ([...password].length < MIN_PASSWORD_LENGTH) return 'short'
  return password === repeated ? null : 'mismatch'
}

/**
 * The password as it goes into the encryption. A keyboard may write “ã” as a single letter or as “a” with
 * the tilde next to it. Without this, the same password would not open the backup on the other device.
 */
export function preparePassword(password: string): string {
  return password.normalize('NFKC')
}

/** Only the date: the file name is in plain sight and cannot carry the nickname. */
export function backupFileName(now: Date): string {
  return `pitoku-${dateOf(now)}.pitoku`
}

export type BackupFailure =
  /** The file was not made by Pitoku. */
  | 'not-a-backup'
  /** The end of the file is missing. */
  | 'incomplete'
  /** Made by a newer version of the app, which this one cannot read. */
  | 'newer'
  /** The password does not open it, or the file was changed. The encryption does not say which. */
  | 'wont-open'
  /** What is in the file does not make up a diary. */
  | 'damaged'

/** The message never carries the password or what is in the backup. */
export class InvalidBackupError extends Error {
  constructor(readonly failure: BackupFailure) {
    super(`Invalid backup: ${failure}`)
    this.name = 'InvalidBackupError'
  }
}

/** What the family sees to recognize a diary before replacing it. */
export type DiarySummary = {
  nickname: string
  entries: number
  goals: number
  supports: number
}

/** The instant the backup was made, in ISO 8601 and UTC. */
export function checkInstant(instant: unknown, field: string): string {
  if (typeof instant !== 'string' || Number.isNaN(Date.parse(instant))) {
    throw new InvalidDataError(field)
  }
  return instant
}
