import { useTexts } from '@/features/region/RegionProvider'
import { TabScreen } from '@/features/navigation/TabScreen'
import { SupportsSection } from './SupportsSection'
import { GoalsSection } from './GoalsSection'
import { usePlanNotices } from './usePlanNotices'

/** Uma seção por assunto. Cada uma cuida dos próprios dados e divide o rodapé com as outras. */
export function PlanScreen() {
  const { plan } = useTexts()
  const { attempt, clearFailure, footer } = usePlanNotices()

  return (
    <TabScreen title={plan.title} footer={footer}>
      <GoalsSection attempt={attempt} clearFailure={clearFailure} />
      <SupportsSection attempt={attempt} clearFailure={clearFailure} />
    </TabScreen>
  )
}
