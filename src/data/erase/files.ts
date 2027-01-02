import { Directory, File, Paths } from 'expo-file-system'
import { defaultDatabaseDirectory, deleteDatabaseAsync } from 'expo-sqlite'

const MARKER_NAME = 'pitoku.erasing'

// Next to the database, which is already outside the system backup.
export const databaseFolder = () => new Directory(`file://${defaultDatabaseDirectory}`)
const marker = () => new File(databaseFolder(), MARKER_NAME)

export async function mark(): Promise<void> {
  marker().create({ intermediates: true, overwrite: true })
}

export async function isMarked(): Promise<boolean> {
  return marker().exists
}

export async function unmark(): Promise<void> {
  marker().delete()
}

const isMarker = (item: File | Directory) => item.name === MARKER_NAME

/** Erases the database and everything in its folder, such as the `-wal` of an interrupted attempt. */
export async function eraseDatabaseFiles(name: string): Promise<void> {
  const folder = databaseFolder()
  if (!folder.exists) return
  // Refuses if a connection is still open. Deleting the file directly would leave it writing.
  if (new File(folder, name).exists) await deleteDatabaseAsync(name)
  for (const item of folder.list()) {
    if (!isMarker(item)) item.delete()
  }
  if (!folder.list().every(isMarker)) throw new Error('A file was left in the database folder')
}

/** What the app writes with family data outside the database: the encrypted backup and the meeting PDF. */
const FAMILY_FILE = /\.(pitoku|pdf)$/i

function hasFamilyData(item: File | Directory): boolean {
  if (item instanceof File) return FAMILY_FILE.test(item.name)
  try {
    return item.list().some(hasFamilyData)
  } catch {
    // A folder the app cannot read belongs to the system, and the app did not write it.
    return false
  }
}

/**
 * Empties the temporary file folders. The system also uses them and may not allow deleting what is its
 * own. That only counts as a failure if a `FAMILY_FILE` is left over. System screen snapshots do not
 * count, and they may show the diary: see ADR 0009.
 */
export async function eraseTempFiles(): Promise<void> {
  const folders = [
    Paths.cache,
    // On iPhone, the file chosen in “Trazer uma cópia” is copied here. On Android it does not exist.
    new Directory(Paths.cache, '..', '..', 'tmp'),
  ]
  for (const folder of folders) {
    if (!folder.exists) continue
    for (const item of folder.list()) {
      try {
        item.delete()
      } catch {
        // The check below decides whether it matters.
      }
    }
    if (folder.list().some(hasFamilyData)) throw new Error('A temporary file was left over')
  }
}
