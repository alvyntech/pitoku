import ChevronDown from 'lucide-react-native/icons/chevron-down'
import { useState } from 'react'

import { Button } from '@/design-system/Button'
import { Card } from '@/design-system/Card'
import { Sheet } from '@/design-system/Sheet'
import { OptionList } from '@/design-system/OptionList'
import { DatePicker } from '@/design-system/DatePicker'
import { AppText } from '@/design-system/AppText'
import type { IsoDate } from '@/domain/date'
import { PERIOD_PRESETS, type Period } from '@/domain/period'
import { SUMMARY_SECTIONS, type OptionalSection } from '@/domain/summary'
import { useTexts } from '@/features/region/RegionProvider'
import { OPTIONAL_SECTIONS, type PeriodChoice } from './useMeeting'

type Props = {
  today: IsoDate
  choice: PeriodChoice
  period: Period
  onSelectPeriod: (choice: PeriodChoice) => void
  onChangeDates: (change: Partial<Period>) => void
  sections: readonly OptionalSection[]
  onSelectSections: (sections: OptionalSection[]) => void
}

/** The period and the sections. The lists open in a sheet, so that the preview stays close to the top. */
export function SummaryChoices({
  today,
  choice,
  period,
  onSelectPeriod,
  onChangeDates,
  sections,
  onSelectSections,
}: Props) {
  const { meeting, dates, today: calendarTexts, navigation } = useTexts()
  const [open, setOpen] = useState<'period' | 'sections' | null>(null)
  const close = () => setOpen(null)

  const periodName = choice === 'dates' ? meeting.period.dates : meeting.period.presets[choice]
  // The first section also counts, because it is always in the summary.
  const sectionNames = meeting.sections.selectedCount(sections.length + 1, SUMMARY_SECTIONS.length)
  const calendar = {
    confirmText: calendarTexts.useDate,
    cancelText: calendarTexts.cancel,
    closeText: navigation.close,
  }

  return (
    <Card>
      <AppText variant="label">{meeting.period.label}</AppText>
      <Button
        variant="secondary"
        icon={ChevronDown}
        label={periodName}
        a11yLabel={`${periodName}. ${meeting.period.label}`}
        onPress={() => setOpen('period')}
      />
      {choice === 'dates' && (
        <>
          <DatePicker
            {...calendar}
            date={period.start}
            to={period.end}
            onChange={(start) => onChangeDates({ start })}
            label={meeting.period.from(dates.long(period.start, today))}
            hint={meeting.period.firstHint}
            title={meeting.period.firstDay}
          />
          <DatePicker
            {...calendar}
            date={period.end}
            from={period.start}
            to={today}
            onChange={(end) => onChangeDates({ end })}
            label={meeting.period.to(dates.long(period.end, today))}
            hint={meeting.period.lastHint}
            title={meeting.period.lastDay}
          />
        </>
      )}

      <AppText variant="label">{meeting.sections.label}</AppText>
      <Button
        variant="secondary"
        icon={ChevronDown}
        label={sectionNames}
        a11yLabel={`${sectionNames}. ${meeting.sections.label}`}
        onPress={() => setOpen('sections')}
      />

      <Sheet
        visible={open === 'period'}
        title={meeting.period.label}
        closeText={navigation.close}
        onClose={close}
      >
        <OptionList<PeriodChoice>
          label={meeting.period.label}
          options={[
            ...PERIOD_PRESETS.map((value) => ({
              value,
              label: meeting.period.presets[value],
            })),
            { value: 'dates', label: meeting.period.dates },
          ]}
          selected={choice}
          onSelect={(next) => {
            close()
            onSelectPeriod(next)
          }}
        />
      </Sheet>

      <Sheet
        visible={open === 'sections'}
        title={meeting.sections.label}
        closeText={navigation.close}
        onClose={close}
      >
        <AppText>{meeting.sections.always}</AppText>
        <OptionList
          multiple
          label={meeting.sections.label}
          options={OPTIONAL_SECTIONS.map((value) => ({
            value,
            label: meeting.sections.names[value],
          }))}
          selectedValues={sections}
          onSelect={onSelectSections}
        />
      </Sheet>
    </Card>
  )
}
