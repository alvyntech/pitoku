import { EraseCard } from '@/features/erase/EraseCard'
import { AppearanceCard } from '@/features/appearance/AppearanceCard'
import { BackupCard } from '@/features/backup/BackupCard'
import { useTexts } from '@/features/region/RegionProvider'
import { StackScreen } from '@/features/navigation/StackScreen'
import { ProfileCard } from '@/features/profile/ProfileCard'
import { AboutCard } from '@/features/about/AboutCard'

export function SettingsScreen() {
  const { settings } = useTexts()

  return (
    <StackScreen title={settings.title}>
      <ProfileCard />
      <AppearanceCard />
      <BackupCard />
      <EraseCard />
      <AboutCard />
    </StackScreen>
  )
}
