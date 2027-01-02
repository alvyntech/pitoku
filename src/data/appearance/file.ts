import { File } from 'expo-file-system'

import { parseAppearance, DEFAULT_APPEARANCE, type AppearancePreference } from '@/domain/appearance'
import { databaseFolder } from '../erase/files'

// Outside the encrypted database, because the appearance applies before it opens. In the same folder, so
// that erasing everything takes it too and the system backup does not. Nothing from the diary goes here.
const file = () => new File(databaseFolder(), 'pitoku.appearance.json')

/** Reads synchronously, so the first render is already right. Without a readable file, follows the device. */
export function loadAppearance(): AppearancePreference {
  try {
    return parseAppearance(JSON.parse(file().textSync()))
  } catch {
    return DEFAULT_APPEARANCE
  }
}

/** `false` if it could not be saved. */
export function saveAppearance(appearance: AppearancePreference): boolean {
  try {
    const destination = file()
    if (!destination.exists) destination.create({ intermediates: true })
    destination.writeSync(JSON.stringify(appearance))
    return true
  } catch {
    return false
  }
}
