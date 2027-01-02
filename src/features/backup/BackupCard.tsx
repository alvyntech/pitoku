import { useRouter } from 'expo-router'
import Download from 'lucide-react-native/icons/download'
import FileDown from 'lucide-react-native/icons/file-down'

import { Button } from '@/design-system/Button'
import { Card } from '@/design-system/Card'
import { AppText } from '@/design-system/AppText'
import { useTexts } from '@/features/region/RegionProvider'

/** The entry point of the backup in Settings. */
export function BackupCard() {
  const { backup } = useTexts()
  const router = useRouter()

  return (
    <Card>
      <AppText variant="section" header>
        {backup.section}
      </AppText>
      <AppText>{backup.description}</AppText>
      <Button
        variant="secondary"
        icon={Download}
        label={backup.openSave}
        onPress={() => router.navigate('/save-backup')}
      />
      <Button
        variant="secondary"
        icon={FileDown}
        label={backup.openRestore}
        onPress={() => router.navigate('/restore-backup')}
      />
    </Card>
  )
}
