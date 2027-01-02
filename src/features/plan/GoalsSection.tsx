import { useTexts } from '@/features/region/RegionProvider'
import { GoalDetails } from './GoalDetails'
import { GoalSheet } from './GoalSheet'
import { PlanSection, type SectionNotices } from './PlanSection'
import { useGoals } from './useGoals'

export function GoalsSection(notices: SectionNotices) {
  const { plan } = useTexts()

  return (
    <PlanSection
      {...notices}
      texts={plan.goals}
      list={useGoals()}
      isArchived={({ archived }) => archived}
      details={(goal) => <GoalDetails goal={goal} />}
      sheet={({ item, ...sheet }) => <GoalSheet goal={item} {...sheet} />}
    />
  )
}
