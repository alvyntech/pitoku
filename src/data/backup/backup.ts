import type { Connection } from '../database/connection'
import { open, close } from './cipher'
import { checkDiary, dumpDiary, type OpenMemory, type CheckedDiary } from './diary'

/** The .pitoku file with the whole diary. */
export async function createBackup(
  connection: Connection,
  password: string,
  now: Date,
): Promise<Uint8Array> {
  const text = await dumpDiary(connection, now)
  return close(new TextEncoder().encode(text), password)
}

/**
 * Opens and checks the whole backup, without touching the saved diary. Throws `InvalidBackupError` with
 * the reason when it is no good. To replace the diary, pass the result to `replaceDiary()`.
 */
export async function openBackup(
  file: Uint8Array,
  password: string,
  openMemory: OpenMemory,
): Promise<CheckedDiary> {
  const content = await open(file, password)
  return checkDiary(new TextDecoder().decode(content), openMemory)
}
