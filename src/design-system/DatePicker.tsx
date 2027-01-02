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
  /** O primeiro dia que dá para escolher. Sem ele, não há limite. */
  from?: IsoDate
  /** O último dia que dá para escolher. */
  to: IsoDate
  onChange: (date: IsoDate) => void
  /** O que o botão mostra, como “Sexta-feira, 25 de dezembro”. */
  label: string
  hint: string
  title: string
  confirmText: string
  cancelText: string
  closeText: string
}

/** Um botão que abre o calendário do sistema: um diálogo no Android, uma folha no iPhone. */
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
  // No iPhone, a data só muda ao confirmar: trocar de mês no calendário já mudaria o valor.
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
        // Sem o título, quem desliga as dicas do leitor de tela ouviria só uma data.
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
