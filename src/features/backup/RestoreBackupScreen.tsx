import { useRouter } from 'expo-router'

import { useTexts } from '@/features/region/RegionProvider'
import { StackScreen } from '@/features/navigation/StackScreen'
import { useReloadDiary } from '@/features/profile/ProfileGate'
import { RestoreBackup, useRestoredNotice } from './RestoreBackup'

// Não usa `useConfirmLeave`: a senha já existe, e sair daqui não perde nada.
export function RestoreBackupScreen() {
  const { backup } = useTexts()
  const router = useRouter()
  const reload = useReloadDiary()
  const notify = useRestoredNotice()

  return (
    <StackScreen title={backup.restore.title}>
      <RestoreBackup
        onRestored={() => {
          router.dismissTo('/')
          reload()
          notify()
        }}
      />
    </StackScreen>
  )
}
