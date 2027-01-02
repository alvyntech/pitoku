import { useRouter } from 'expo-router'

import { useTexts } from '@/features/region/RegionProvider'
import { Screen } from '@/features/navigation/Screen'
import { useReloadDiary } from '@/features/profile/ProfileGate'
import { RestoreBackup, useRestoredNotice } from './RestoreBackup'

// Does not use `useConfirmLeave`: the password already exists, and leaving here loses nothing.
export function RestoreBackupScreen() {
  const { backup } = useTexts()
  const router = useRouter()
  const reload = useReloadDiary()
  const notify = useRestoredNotice()

  return (
    <Screen overTabs title={backup.restore.title}>
      <RestoreBackup
        onRestored={() => {
          router.dismissTo('/')
          reload()
          notify()
        }}
      />
    </Screen>
  )
}
