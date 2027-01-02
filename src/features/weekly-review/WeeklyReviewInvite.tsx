import { useRouter } from 'expo-router'
import ListChecks from 'lucide-react-native/icons/list-checks'

import { Button } from '@/design-system/Button'
import { Card } from '@/design-system/Card'
import { AppText } from '@/design-system/AppText'
import { useTexts } from '@/features/region/RegionProvider'

/**
 * The entry point of the review, in the plan tab. It does not say whether answers are missing, to
 * avoid pressure.
 */
export function WeeklyReviewInvite() {
  const router = useRouter()
  const { weeklyReview } = useTexts()

  return (
    <Card>
      <AppText variant="section" header>
        {weeklyReview.title}
      </AppText>
      <AppText>{weeklyReview.invite}</AppText>
      <Button
        icon={ListChecks}
        label={weeklyReview.open}
        onPress={() => router.navigate('/weekly-review')}
      />
    </Card>
  )
}
