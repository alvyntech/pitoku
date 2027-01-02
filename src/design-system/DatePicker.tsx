import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker'
import CalendarDays from 'lucide-react-native/icons/calendar-days'
import { useState } from 'react'
import { Platform, useColorScheme } from 'react-native'

import { dateOf, instantOf, type IsoDate } from '@/domain/date'
import { Button } from './Button'
import { Sheet } from './Sheet'
import { useColors } from './useColors'

type Props = {
  date: IsoDate
  /** The first day that can be chosen. Without it, there is no limit. */
  from?: IsoDate
  /** The last day that can be chosen. */
  to: IsoDate
  onChange: (date: IsoDate) => void
  /** What the button shows, such as “Sexta-feira, 25 de dezembro”. */
  label: string
  hint: string
  title: string
  confirmText: string
  cancelText: string
  closeText: string
}

/** A button that opens the system calendar: a dialog on Android, a sheet on iPhone. */
export function DatePicker({
  date,
  from,
  to,
  onChange,
  label,
  hint,
  title,
  confirmText,
  cancelText,
  closeText,
}: Props) {
  const colors = useColors()
  const scheme = useColorScheme()
  // On iPhone, the date changes only on confirm: changing the month in the calendar would already change it.
  const [draft, setDraft] = useState<IsoDate | null>(null)

  const minimumDate = from === undefined ? undefined : instantOf(from)

  function open() {
    if (Platform.OS !== 'android') return setDraft(date)
    DateTimePickerAndroid.open({
      mode: 'date',
      value: instantOf(date),
      minimumDate,
      maximumDate: instantOf(to),
      positiveButton: { label: confirmText },
      negativeButton: { label: cancelText },
      onValueChange: (_, selected) => onChange(dateOf(selected)),
    })
  }

  return (
    <>
      <Button
        variant="secondary"
        icon={CalendarDays}
        label={label}
        // Without the title, people who turn off the screen reader hints would hear only a date.
        a11yLabel={`${label}. ${title}`}
        hint={hint}
        onPress={open}
      />
      <Sheet
        visible={draft !== null}
        title={title}
        closeText={closeText}
        onClose={() => setDraft(null)}
      >
        {draft !== null && (
          <>
            <DateTimePicker
              mode="date"
              display="inline"
              value={instantOf(draft)}
              minimumDate={minimumDate}
              maximumDate={instantOf(to)}
              accentColor={colors.accent}
              themeVariant={scheme === 'dark' ? 'dark' : 'light'}
              onValueChange={(_, selected) => setDraft(dateOf(selected))}
            />
            <Button
              label={confirmText}
              onPress={() => {
                setDraft(null)
                onChange(draft)
              }}
            />
          </>
        )}
      </Sheet>
    </>
  )
}
