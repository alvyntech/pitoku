import { useState } from 'react'

import { Button } from '@/design-system/Button'
import { Card } from '@/design-system/Card'
import { ErrorMessage } from '@/design-system/ErrorMessage'
import { AppText } from '@/design-system/AppText'
import type { AdjustedItem } from '@/domain/summary-adjustments'
import { useTexts } from '@/features/region/RegionProvider'
import { Screen } from '@/features/navigation/Screen'
import { TabActions } from '@/features/navigation/TabActions'
import { SummaryChoices } from './SummaryChoices'
import { EditItemSheet } from './EditItemSheet'
import { SectionItems } from './SectionItems'
import { SummaryPreview } from './SummaryPreview'
import { useMeeting } from './useMeeting'

/** The family chooses what to take and sees the page before anything leaves the device. */
export function MeetingScreen() {
  const { meeting } = useTexts()
  const { built, period, ...screen } = useMeeting()
  const [editing, setEditing] = useState<AdjustedItem | null>(null)
  const filledSections = built?.sections.filter(({ items }) => items.length > 0) ?? []

  return (
    <Screen title={meeting.title} header={<TabActions />}>
      <AppText>{meeting.introduction}</AppText>
      <SummaryChoices
        today={screen.today}
        choice={screen.choice}
        period={period}
        onSelectPeriod={screen.selectPeriod}
        onChangeDates={screen.changeDates}
        sections={screen.sections}
        onSelectSections={screen.selectSections}
      />

      {screen.loadFailed && (
        <Card>
          <ErrorMessage text={meeting.loadFailed} />
          <Button variant="secondary" label={meeting.retry} onPress={() => void screen.load()} />
        </Card>
      )}

      {built && <SummaryPreview built={built} period={period} />}

      {built && filledSections.length > 0 && (
        <>
          <AppText variant="section" header>
            {meeting.items.title}
          </AppText>
          <AppText color="textSecondary">{meeting.items.help}</AppText>
          {filledSections.map((section) => (
            <SectionItems
              key={section.id}
              section={section}
              pageSection={built.page.sections.find(({ id }) => id === section.id)}
              onEdit={setEditing}
              onHide={screen.hide}
              onShow={screen.show}
              onRevert={screen.revert}
            />
          ))}
        </>
      )}

      {editing && (
        <EditItemSheet
          item={editing}
          onUse={(text) => screen.edit(editing, text)}
          onClose={() => setEditing(null)}
        />
      )}
    </Screen>
  )
}
