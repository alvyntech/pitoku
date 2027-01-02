import { useTexts } from '@/features/region/RegionProvider'
import { WeeklyReviewInvite } from '@/features/weekly-review/WeeklyReviewInvite'
import { SupportSheet } from './SupportSheet'
import { PlanSection, type SectionNotices } from './PlanSection'
import { useSupports } from './useSupports'

export function SupportsSection(notices: SectionNotices) {
  const { plan } = useTexts()
  const supports = useSupports()
  const existing = Array.isArray(supports.items) ? supports.items.map(({ text }) => text) : []

  return (
    <>
      <PlanSection
        {...notices}
        texts={plan.supports}
        list={supports}
        isArchived={({ archived }) => archived}
        sheet={({ item, ...sheet }) => (
          <SupportSheet support={item} existing={existing} {...sheet} />
        )}
      />
      {/* With only archived ones, there are still weeks to review. */}
      {existing.length > 0 && <WeeklyReviewInvite />}
    </>
  )
}
