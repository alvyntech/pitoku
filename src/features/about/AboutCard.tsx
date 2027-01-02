import { useRouter } from 'expo-router'
import Info from 'lucide-react-native/icons/info'

import { Button } from '@/design-system/Button'
import { Card } from '@/design-system/Card'
import { AppText } from '@/design-system/AppText'
import { useTexts } from '@/features/region/RegionProvider'

/** The entry point in Settings. */
export function AboutCard() {
  const { about } = useTexts()
  const router = useRouter()

  return (
    <Card>
      <AppText variant="section" header>
        {about.title}
      </AppText>
      <AppText>{about.summary}</AppText>
      <Button
        variant="secondary"
        icon={Info}
        label={about.open}
        onPress={() => router.navigate('/about')}
      />
    </Card>
  )
}
