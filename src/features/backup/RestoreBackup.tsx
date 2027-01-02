import { Alert } from 'react-native'

import { summarizeDiary, replaceDiary } from '@/data/backup/diary'
import { useDatabase } from '@/features/database/DatabaseGate'
import { useTexts } from '@/features/region/RegionProvider'
import { RestoreSteps } from './RestoreSteps'

/** Traz uma cópia para o diário aberto. Serve em Ajustes e nas boas-vindas, onde ainda não há perfil. */
export function RestoreBackup({ onRestored }: { onRestored: () => void }) {
  const database = useDatabase()
  return (
    <RestoreSteps
      loadCurrent={() => summarizeDiary(database)}
      onReplace={async (diary) => {
        await replaceDiary(database, diary)
        onRestored()
      }}
    />
  )
}

/** Avisa pelo sistema, porque a tela que restaurou já saiu quando o diário novo aparece. */
export function useRestoredNotice() {
  const { backup } = useTexts()
  const { title, message } = backup.restore.restored
  return () => Alert.alert(title, message)
}
