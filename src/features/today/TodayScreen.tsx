import { useRouter } from 'expo-router'
import { Image, StyleSheet, useWindowDimensions, View } from 'react-native'

import { UndoNotice } from '@/design-system/UndoNotice'
import { Button } from '@/design-system/Button'
import { Card } from '@/design-system/Card'
import { ErrorMessage } from '@/design-system/ErrorMessage'
import { DatePicker } from '@/design-system/DatePicker'
import { AppText } from '@/design-system/AppText'
import { SPACE, RADIUS } from '@/design-system/tokens'
import type { IsoDate } from '@/domain/date'
import type { Entry, EntryType } from '@/domain/entry'
import { useTexts } from '@/features/region/RegionProvider'
import { Screen } from '@/features/navigation/Screen'
import { TabActions } from '@/features/navigation/TabActions'
import { useProfile } from '@/features/profile/ProfileGate'
import { EntryButtons } from '@/features/entry/EntryButtons'
import { EntryRow } from '@/features/entry/EntryRow'
import bird from '../../../assets/brand/bird.png'
import { useToday } from './useToday'

/** Above this, the drawing would squeeze the question. */
const TEXT_WITH_IMAGE = 1.3

/**
 * Variant A of the prototype: the six types in view, then what is waiting for a reply and the
 * latest entries.
 */
export function TodayScreen() {
  const router = useRouter()
  const { fontScale } = useWindowDimensions()
  const { nickname } = useProfile()
  const { today: texts, dates, navigation, entry } = useTexts()
  const { date, today, lists, notice, failure, ...actions } = useToday()
  const long = dates.long(date, today)

  const select = (type: EntryType) => {
    if (type === 'full_day') void actions.saveFullDay()
    else router.navigate({ pathname: '/new-entry', params: { type, date } })
  }

  const message = () => {
    if (notice?.type === 'alreadySaved') return texts.alreadySaved
    if (notice?.type === 'restored') return texts.restored
    if (notice?.type !== 'saved') return texts.undone
    const { type, date: day } = notice.entry
    const saved = type === 'full_day' ? texts.fullDay : texts.entry
    return day === today ? saved.today : saved.otherDay(dates.short(day, today))
  }

  const undoLast = () => {
    if (notice?.type === 'saved') return () => void actions.undo(notice.entry)
    if (notice?.type === 'undone') return () => void actions.restore(notice.removed)
  }

  const open = ({ id }: Entry) => router.navigate({ pathname: '/entry/[id]', params: { id } })

  const writeError = failure !== null && failure !== 'loadFailed'

  return (
    <Screen
      title={texts.title}
      header={<TabActions />}
      footer={
        (notice || writeError) && (
          <View style={styles.footer}>
            {writeError && <ErrorMessage text={texts[failure]} />}
            {notice && (
              <UndoNotice
                message={message()}
                undoText={notice.type === 'undone' ? texts.restore : texts.undo}
                onUndo={undoLast()}
                closeText={texts.closeNotice}
                onClose={actions.closeNotice}
              />
            )}
          </View>
        )
      }
    >
      <DatePicker
        date={date}
        to={today}
        onChange={actions.selectDate}
        label={texts.selectedDate(long)}
        hint={texts.dateHint}
        title={texts.dateTitle}
        confirmText={texts.useDate}
        cancelText={texts.cancel}
        closeText={navigation.close}
      />
      {date !== today && (
        <Button
          variant="text"
          label={texts.backToToday}
          onPress={() => actions.selectDate(today)}
        />
      )}

      <View style={styles.greeting}>
        <View style={styles.question}>
          <AppText variant="section" header>
            {texts.question(nickname)}
          </AppText>
          <AppText variant="caption" color="textSecondary">
            {texts.oneTap}
          </AppText>
        </View>
        {/* Decoration: the screen reader goes from the question to the buttons. */}
        {fontScale <= TEXT_WITH_IMAGE && (
          <View style={styles.crop}>
            <Image
              source={bird}
              accessible={false}
              importantForAccessibility="no"
              style={styles.image}
            />
          </View>
        )}
      </View>
      <EntryButtons
        onSelect={select}
        hints={{
          full_day: texts.fullDayHint,
          short_day: entry.types.short_day.when,
          stay_home: entry.types.stay_home.when,
          incident: entry.types.incident.when,
          chat: entry.types.chat.when,
          worked: entry.types.worked.when,
        }}
      />

      {failure === 'loadFailed' && (
        <Card>
          <ErrorMessage text={texts.loadFailed} />
          <Button variant="secondary" label={texts.retry} onPress={() => void actions.load()} />
        </Card>
      )}
      {lists && lists.waiting.length > 0 && (
        <EntryList title={entry.waiting} entries={lists.waiting} today={today} onOpen={open} />
      )}
      {lists && lists.recent.length > 0 && (
        <EntryList title={texts.recent} entries={lists.recent} today={today} onOpen={open}>
          <Button
            variant="text"
            label={texts.openDiary}
            // It may have stayed on Settings or Help. Navigating would open a second diary over them.
            onPress={() => router.dismissTo('/diary')}
          />
        </EntryList>
      )}
      {lists?.recent.length === 0 && (
        <Card>
          <AppText variant="section" header>
            {texts.firstDay.title}
          </AppText>
          <AppText>{texts.firstDay.description}</AppText>
        </Card>
      )}
    </Screen>
  )
}

type ListProps = {
  title: string
  entries: Entry[]
  today: IsoDate
  onOpen: (entry: Entry) => void
  children?: React.ReactNode
}

function EntryList({ title, entries, today, onOpen, children }: ListProps) {
  return (
    <Card>
      <AppText variant="section" header>
        {title}
      </AppText>
      {entries.map((entry) => (
        <EntryRow key={entry.id} entry={entry} today={today} onPress={() => onOpen(entry)} />
      ))}
      {children}
    </Card>
  )
}

const styles = StyleSheet.create({
  greeting: { flexDirection: 'row', alignItems: 'center', gap: SPACE.m },
  question: { flex: 1, gap: SPACE.xs },
  // The scene is wide: only the bird appears here, between 30% and 75% of the width.
  crop: { width: 124, height: 100, borderRadius: RADIUS.card, overflow: 'hidden' },
  image: { position: 'absolute', left: -76, width: 262, height: 100 },
  footer: { gap: SPACE.s, paddingHorizontal: SPACE.l, paddingVertical: SPACE.s },
})
