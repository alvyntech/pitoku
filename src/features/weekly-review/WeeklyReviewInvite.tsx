import { useRouter } from 'expo-router'
import ListChecks from 'lucide-react-native/icons/list-checks'

import { Button } from '@/design-system/Button'
import { Card } from '@/design-system/Card'
import { AppText } from '@/design-system/AppText'
import { useTexts } from '@/features/region/RegionProvider'

/** A entrada da revisão, na aba do plano. Não diz se falta responder, para não cobrar. */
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
        onPress={() => router.navigate('/apoios-da-semana')}
      />
    </Card>
  )
}
