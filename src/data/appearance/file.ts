import { File } from 'expo-file-system'

import { parseAppearance, DEFAULT_APPEARANCE, type AppearancePreference } from '@/domain/appearance'
import { databaseFolder } from '../erase/files'

// Fora do banco cifrado, porque a aparência vale antes de ele abrir. Na mesma pasta, para o apagar tudo
// levar junto e o backup do sistema não levar. Aqui não entra nada do diário.
const file = () => new File(databaseFolder(), 'pitoku.appearance.json')

/** Lê na hora, para o primeiro desenho já sair certo. Sem um arquivo que dê para ler, segue o aparelho. */
export function loadAppearance(): AppearancePreference {
  try {
    return parseAppearance(JSON.parse(file().textSync()))
  } catch {
    return DEFAULT_APPEARANCE
  }
}

/** `false` se não deu para guardar. */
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
