import { Directory, File, Paths } from 'expo-file-system'
import { shareAsync } from 'expo-sharing'

import { InvalidBackupError } from '@/domain/backup'

// A file with no known type. With another type, the system could change the extension.
const MIME_TYPE = 'application/octet-stream'

/** Years of text entries fit with room to spare. A video picked by mistake does not go into memory. */
const MAX_SIZE = 64 * 1024 * 1024

/** Opens the system file picker. Null if the person gives up. */
export async function pickFile(): Promise<Uint8Array | null> {
  // No type filter: the system does not know .pitoku and would show it greyed out in the list.
  const { result: file } = await File.pickFileAsync()
  if (!file) return null
  if (file.size > MAX_SIZE) throw new InvalidBackupError('not-a-backup')
  return file.bytes()
}

/** The system share sheet. On iPhone, it also saves to Files. */
export async function share(backup: Uint8Array, name: string): Promise<void> {
  // The previous one is removed now, and not when the sheet closes: on Android, the other app may
  // still be reading it.
  const folder = new Directory(Paths.cache, 'backups')
  if (folder.exists) folder.delete()
  folder.create()
  const file = new File(folder, name)
  await file.write(backup)
  await shareAsync(file.uri, { mimeType: MIME_TYPE })
}

/** Saves to a folder on the device, without depending on another app. `false` if the person gives up. */
export async function saveToFolder(backup: Uint8Array, name: string): Promise<boolean> {
  const folder = await Directory.pickDirectoryAsync().catch(() => null)
  if (!folder) return false
  const file = folder.createFile(name, MIME_TYPE)
  try {
    await file.write(backup)
    // Anyone who only finds out that a file is incomplete when restoring has already lost the
    // diary.
    if ((await file.bytes()).length !== backup.length) {
      throw new Error('The file is incomplete')
    }
  } catch (error) {
    // With the final name, the leftover would pass for a good backup.
    try {
      file.delete()
    } catch {
      // If it cannot even be deleted, the error that matters is the one from the write.
    }
    throw error
  }
  return true
}
