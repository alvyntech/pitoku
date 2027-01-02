import { useRouter } from 'expo-router'
import Trash from 'lucide-react-native/icons/trash-2'

import { Button } from '@/design-system/Button'
import { Card } from '@/design-system/Card'
import { AppText } from '@/design-system/AppText'
import { useTexts } from '@/features/region/RegionProvider'

/** The entry point in Settings. It only opens the screen: a press here erases nothing. */
export function EraseCard() {
  const { erase } = useTexts()
  const router = useRouter()

  return (
    <Card>
      <AppText variant="section" header>
        {erase.section}
      </AppText>
      <AppText>{erase.summary}</AppText>
      <Button
        variant="secondary"
        icon={Trash}
        label={erase.open}
        onPress={() => router.navigate('/erase-all')}
      />
    </Card>
  )
}
