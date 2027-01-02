import { useRouter } from 'expo-router'
import CircleQuestionMark from 'lucide-react-native/icons/circle-question-mark'

import { Group } from '@/design-system/Group'
import { Row } from '@/design-system/Row'
import { useTexts } from '@/features/region/RegionProvider'
import { Screen } from '@/features/navigation/Screen'
import { TabActions } from '@/features/navigation/TabActions'
import { SupportsSection } from './SupportsSection'
import { GoalsSection } from './GoalsSection'
import { usePlanNotices } from './usePlanNotices'

/** One section per subject. Each one takes care of its own data and shares the footer with the others. */
export function PlanScreen() {
  const { plan } = useTexts()
  const router = useRouter()
  const { attempt, clearFailure, footer } = usePlanNotices()

  return (
    <Screen title={plan.title} header={<TabActions />} footer={footer}>
      <GoalsSection attempt={attempt} clearFailure={clearFailure} />
      <SupportsSection attempt={attempt} clearFailure={clearFailure} />
      <Group>
        <Row icon={CircleQuestionMark} name={plan.help} onPress={() => router.navigate('/help')} />
      </Group>
    </Screen>
  )
}
