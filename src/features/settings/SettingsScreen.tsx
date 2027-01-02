import { useRouter } from 'expo-router'
import CircleQuestionMark from 'lucide-react-native/icons/circle-question-mark'

import { Group } from '@/design-system/Group'
import { Row } from '@/design-system/Row'
import { EraseCard } from '@/features/erase/EraseCard'
import { AppearanceCard } from '@/features/appearance/AppearanceCard'
import { BackupCard } from '@/features/backup/BackupCard'
import { useTexts } from '@/features/region/RegionProvider'
import { Screen } from '@/features/navigation/Screen'
import { ProfileCard } from '@/features/profile/ProfileCard'
import { AboutCard } from '@/features/about/AboutCard'

export function SettingsScreen() {
  const { settings, help } = useTexts()
  const router = useRouter()

  return (
    <Screen title={settings.title}>
      <ProfileCard />
      <AppearanceCard />
      <BackupCard />
      <Group>
        <Row icon={CircleQuestionMark} name={help.title} onPress={() => router.navigate('/help')} />
      </Group>
      <EraseCard />
      <AboutCard />
    </Screen>
  )
}
