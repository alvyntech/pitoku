import { useLocalSearchParams, useRouter } from 'expo-router'
import Check from 'lucide-react-native/icons/check'
import Clock3 from 'lucide-react-native/icons/clock-3'
import Pencil from 'lucide-react-native/icons/pencil'
import Trash2 from 'lucide-react-native/icons/trash-2'
import { useState } from 'react'
import { StyleSheet, View } from 'react-native'

import { UndoNotice } from '@/design-system/UndoNotice'
import { Button } from '@/design-system/Button'
import { Card } from '@/design-system/Card'
import { Tag } from '@/design-system/Tag'
import { ErrorMessage } from '@/design-system/ErrorMessage'
import { DatePicker } from '@/design-system/DatePicker'
import { AppText } from '@/design-system/AppText'
import { SPACE } from '@/design-system/tokens'
import type { IsoDate } from '@/domain/date'
import type { Entry } from '@/domain/entry'
import { useTexts } from '@/features/region/RegionProvider'
import { Screen } from '@/features/navigation/Screen'
import { TypeImage } from '@/features/entry/TypeImage'
import { EntryFacts } from './EntryFacts'
import { useEntry } from './useEntry'
import { PreviousVersions } from './PreviousVersions'

/** Everything saved in an entry, with the previous versions, Edit and Delete. */
export function EntryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { diary, entry: entryTexts, today: todayTexts } = useTexts()
  const texts = diary.entry
  const router = useRouter()
  const { loaded, today, failure, notice, ...actions } = useEntry(id)
  const entry = loaded?.entry
  const writeError = failure !== null && failure !== 'loadFailed'
  const supportOf = (supportId: string | null) =>
    loaded?.supports.find((support) => support.id === supportId)?.text ?? null

  const undo =
    notice === 'checked'
      ? actions.undoReply
      : notice === 'removed' && actions.canRestore
        ? actions.restore
        : undefined

  return (
    <Screen
      overTabs
      title={texts.title}
      footer={
        (notice || writeError) && (
          <View style={styles.footer}>
            {writeError && <ErrorMessage text={texts[failure]} />}
            {notice && (
              <UndoNotice
                message={texts[notice]}
                undoText={todayTexts.undo}
                onUndo={undo && (() => void undo())}
                closeText={todayTexts.closeNotice}
                onClose={actions.closeNotice}
              />
            )}
          </View>
        )
      }
    >
      {failure === 'loadFailed' && (
        <Card>
          <ErrorMessage text={texts.loadFailed} />
          <Button variant="secondary" label={diary.retry} onPress={() => void actions.load()} />
        </Card>
      )}
      {loaded && !entry && <AppText>{actions.canRestore ? texts.deadline : texts.missing}</AppText>}
      {entry && (
        <>
          <Card>
            <TypeImage type={entry.type} size={40} />
            {/* Not in the header, which cuts what does not fit in one line. */}
            <AppText variant="section" header>
              {entryTexts.types[entry.type].title}
            </AppText>
            <EntryFacts data={entry} support={supportOf(entry.supportId)} today={today} />
          </Card>
          {entry.waiting && (
            <Reply chat={entry} today={today} onMark={(day) => void actions.markReplied(day)} />
          )}
          <Button
            variant="secondary"
            icon={Pencil}
            label={texts.edit}
            onPress={() => router.navigate({ pathname: '/entry/[id]/edit', params: { id } })}
          />
          <PreviousVersions versions={loaded.versions} supportOf={supportOf} today={today} />
          <Button
            variant="text"
            icon={Trash2}
            label={texts.remove}
            hint={texts.removeHint}
            onPress={() => void actions.remove()}
          />
        </>
      )}
    </Screen>
  )
}

type ReplyProps = { chat: Entry; today: IsoDate; onMark: (day: IsoDate) => void }

/** The day is already set to today: when the reply has just arrived, one press is enough. */
function Reply({ chat, today, onMark }: ReplyProps) {
  const { diary, entry, dates, today: dateTexts, navigation } = useTexts()
  const texts = diary.entry
  const [selected, setSelected] = useState<IsoDate | null>(null)
  const day = selected ?? today

  return (
    <Card>
      <Tag tone="waiting" icon={Clock3} text={entry.waiting} />
      <AppText variant="section" header>
        {texts.question}
      </AppText>
      <View style={styles.date}>
        <AppText variant="label">{texts.replyDate}</AppText>
        <DatePicker
          date={day}
          // The reply does not come before the chat.
          from={chat.date < today ? chat.date : today}
          to={today}
          onChange={setSelected}
          label={diary.day(dates.long(day, today))}
          hint={texts.dateHint}
          title={texts.replyDate}
          confirmText={dateTexts.useDate}
          cancelText={dateTexts.cancel}
          closeText={navigation.close}
        />
      </View>
      <Button icon={Check} label={texts.mark} onPress={() => onMark(day)} />
    </Card>
  )
}

const styles = StyleSheet.create({
  date: { gap: SPACE.s },
  footer: { gap: SPACE.s, paddingHorizontal: SPACE.l, paddingVertical: SPACE.s },
})
