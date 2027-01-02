import type { Connection } from '../database/connection'
import { open, close } from './cipher'
import { checkDiary, dumpDiary, type OpenMemory, type CheckedDiary } from './diary'

/** O arquivo .pitoku com o diário inteiro. */
export async function createBackup(
  connection: Connection,
  password: string,
  now: Date,
): Promise<Uint8Array> {
  const text = await dumpDiary(connection, now)
  return close(new TextEncoder().encode(text), password)
}

/**
 * Abre e confere a cópia inteira, sem tocar no diário guardado. Dá `InvalidBackupError` com o motivo quando
 * ela não serve. Para trocar o diário, passe o resultado a `replaceDiary()`.
 */
export async function openBackup(
  file: Uint8Array,
  password: string,
  openMemory: OpenMemory,
): Promise<CheckedDiary> {
  const content = await open(file, password)
  return checkDiary(new TextDecoder().decode(content), openMemory)
}
