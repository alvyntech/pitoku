import { Alert } from 'react-native'

import { summarizeDiary, replaceDiary } from '@/data/backup/diary'
import { useDatabase } from '@/features/database/DatabaseGate'
import { useTexts } from '@/features/region/RegionProvider'
import { RestoreSteps } from './RestoreSteps'

/**
 * Brings a backup into the open diary. Used in Settings and in the onboarding, where there is no
 * profile yet.
 */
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

/** Uses a system alert, because the screen that restored is already gone when the new diary appears. */
export function useRestoredNotice() {
  const { backup } = useTexts()
  const { title, message } = backup.restore.restored
  return () => Alert.alert(title, message)
}
