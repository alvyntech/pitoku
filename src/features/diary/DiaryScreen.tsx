import { useRouter } from 'expo-router'
import ListFilter from 'lucide-react-native/icons/list-filter'
import { memo, useCallback, useState } from 'react'
import { SectionList, StyleSheet, View } from 'react-native'

import { Button } from '@/design-system/Button'
import { Card } from '@/design-system/Card'
import { ErrorMessage } from '@/design-system/ErrorMessage'
import { AppText } from '@/design-system/AppText'
import { SPACE } from '@/design-system/tokens'
import { useIosAnnouncement } from '@/design-system/useIosAnnouncement'
import type { Entry } from '@/domain/entry'
import { useTexts } from '@/features/region/RegionProvider'
import { Screen } from '@/features/navigation/Screen'
import { TabActions } from '@/features/navigation/TabActions'
import { EntryRow } from '@/features/entry/EntryRow'
import { DiaryFilters } from './DiaryFilters'
import { useDiary, type DiaryFilter } from './useDiary'

/** The whole diary, by day. The list only mounts what is near the screen. */
export function DiaryScreen() {
  const router = useRouter()
  const { diary: texts, dates } = useTexts()
  const { filter, applyFilter, clear, loaded, days, loadFailed, load } = useDiary()
  const [choosingType, setChoosingType] = useState(false)
  const filtered = filter.type !== null || filter.waiting

  const open = useCallback(
    (id: string) => router.navigate({ pathname: '/entry/[id]', params: { id } }),
    [router],
  )

  return (
    <Screen
      title={texts.title}
      header={
        <TabActions
          action={{
            label: filtered ? texts.filterOn : texts.filterEntries,
            symbol: filtered
              ? 'line.3.horizontal.decrease.circle.fill'
              : 'line.3.horizontal.decrease',
            icon: ListFilter,
            look: filtered ? 'on' : undefined,
            onPress: () => setChoosingType(true),
          }}
        />
      }
      list={(scroll) => (
        <SectionList
          {...scroll}
          sections={days}
          keyExtractor={({ id }) => id}
          renderItem={({ item }) => <Item entry={item} onOpen={open} />}
          renderSectionHeader={({ section: { day } }) => (
            <View style={styles.day}>
              <AppText variant="label" color="textSecondary" header>
                {texts.day(dates.long(day, loaded!.today))}
              </AppText>
            </View>
          )}
          // Fixed at the top, the day would cover the entries with large text.
          stickySectionHeadersEnabled={false}
          contentContainerStyle={styles.content}
          ListHeaderComponent={
            <View style={styles.top}>
              <DiaryFilters
                filter={filter}
                onFilter={applyFilter}
                onClear={clear}
                choosingType={choosingType}
                onChooseType={setChoosingType}
              />
              {loadFailed && (
                <Card>
                  <ErrorMessage text={texts.loadFailed} />
                  <Button variant="secondary" label={texts.retry} onPress={() => void load()} />
                </Card>
              )}
              {loaded && <ResultCount count={loaded.entries.length} filter={loaded.filter} />}
            </View>
          }
        />
      )}
    />
  )
}

type ItemProps = { entry: Entry; onOpen: (id: string) => void }

const Item = memo(function Item({ entry, onOpen }: ItemProps) {
  return (
    <View style={styles.item}>
      <Card>
        <EntryRow entry={entry} onPress={() => onOpen(entry.id)} />
      </Card>
    </View>
  )
})

/** How many entries the filter found, or what to do when there are none. */
function ResultCount({ count, filter }: { count: number; filter: DiaryFilter }) {
  const router = useRouter()
  const { diary: texts, entry } = useTexts()
  const { waiting } = filter
  const type = filter.type && entry.types[filter.type].title
  const filtered = type !== null || waiting
  // Only chats wait for a reply: with that type, what is missing is pending chats, not another
  // type.
  const onlyWaiting = waiting && (filter.type === null || filter.type === 'chat')
  const empty =
    texts.empty[onlyWaiting ? 'waiting' : waiting ? 'together' : filter.type ? 'type' : 'diary']
  const message = count === 0 ? empty.title(type) : texts.found(count, type, waiting)
  // Screen reader users learn what the filter did without going through the list.
  useIosAnnouncement(filtered ? message : undefined)

  if (count > 0) {
    return (
      <View accessibilityLiveRegion="polite">
        {filtered && (
          <AppText variant="caption" color="textSecondary">
            {message}
          </AppText>
        )}
      </View>
    )
  }

  return (
    <Card>
      <View accessibilityLiveRegion="polite">
        <AppText variant="section" header>
          {message}
        </AppText>
      </View>
      <AppText>{empty.description}</AppText>
      {!filtered && <Button label={texts.start} onPress={() => router.navigate('/new-entry')} />}
    </Card>
  )
}

// No `gap` in the content: the list calculates the position of each item from its height.
const styles = StyleSheet.create({
  content: { padding: SPACE.l },
  top: { gap: SPACE.l },
  day: { paddingTop: SPACE.l, paddingBottom: SPACE.s },
  item: { paddingBottom: SPACE.s },
})
