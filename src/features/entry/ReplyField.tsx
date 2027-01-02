import { StyleSheet, View } from 'react-native'

import { OptionList } from '@/design-system/OptionList'
import { DatePicker } from '@/design-system/DatePicker'
import { AppText } from '@/design-system/AppText'
import { SPACE } from '@/design-system/tokens'
import type { IsoDate } from '@/domain/date'
import { replyStatus, type EntryEdit, type ReplyStatus } from '@/domain/entry-edit'
import { useTexts } from '@/features/region/RegionProvider'

type Props = { edit: EntryEdit; today: IsoDate; onChange: (changes: Partial<EntryEdit>) => void }

/** A resposta da escola em uma conversa que já está no diário, com o dia em que chegou. */
export function ReplyField({ edit, today, onChange }: Props) {
  const { entry: texts, diary, dates, today: dateTexts, navigation } = useTexts()
  const status = replyStatus(edit)
  const day = edit.repliedOn ?? today

  const select = (next: ReplyStatus) =>
    onChange(
      {
        none: { waiting: false, repliedOn: null },
        // O dia continua aqui, para o caso de o toque ter sido sem querer.
        waiting: { waiting: true },
        replied: { waiting: false, repliedOn: day },
      }[next],
    )

  return (
    <View style={styles.group}>
      <OptionList<ReplyStatus>
        label={texts.reply}
        options={[
          { value: 'none', label: texts.edit.noReply },
          { value: 'waiting', label: texts.waiting },
          { value: 'replied', label: texts.edit.replied },
        ]}
        selected={status}
        onSelect={select}
      />
      {status === 'replied' && (
        <>
          <AppText variant="label">{diary.entry.replyDate}</AppText>
          <DatePicker
            date={day}
            // A resposta não vem antes da conversa.
            from={edit.date < today ? edit.date : today}
            to={today}
            onChange={(repliedOn) => onChange({ repliedOn })}
            label={diary.day(dates.long(day, today))}
            hint={diary.entry.dateHint}
            title={diary.entry.replyDate}
            confirmText={dateTexts.useDate}
            cancelText={dateTexts.cancel}
            closeText={navigation.close}
          />
        </>
      )}
    </View>
  )
}

const styles = StyleSheet.create({ group: { gap: SPACE.s } })
