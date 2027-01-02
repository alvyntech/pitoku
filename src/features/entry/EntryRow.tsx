import ChevronRight from 'lucide-react-native/icons/chevron-right'
import Clock3 from 'lucide-react-native/icons/clock-3'
import { Pressable, StyleSheet, View } from 'react-native'

import { Tag } from '@/design-system/Tag'
import { Icon } from '@/design-system/Icon'
import { AppText } from '@/design-system/AppText'
import { SPACE, RADIUS, MIN_TOUCH_SIZE } from '@/design-system/tokens'
import { useColors } from '@/design-system/useColors'
import type { IsoDate } from '@/domain/date'
import type { Entry } from '@/domain/entry'
import { excerpt } from '@/domain/text'
import { useTexts } from '@/features/region/RegionProvider'
import { TypeImage } from './TypeImage'

const MAX_LETTERS = 140

type Props = {
  entry: Entry
  /** Sem ele, a linha não mostra a data. No Diário, ela já está no título do dia. */
  today?: IsoDate
  onPress: () => void
}

/** Um registro em uma lista. O leitor de tela lê a linha de uma vez, e o toque abre o detalhe. */
export function EntryRow({ entry, today, onPress }: Props) {
  const colors = useColors()
  const texts = useTexts()
  const { type, date, note, waiting } = entry

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint={texts.diary.open}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.accentSubtle }]}
    >
      <View style={[styles.image, { backgroundColor: colors.subtle }]}>
        <TypeImage type={type} size={24} />
      </View>
      <View style={styles.content}>
        <View style={styles.top}>
          <AppText variant="label" style={styles.title}>
            {texts.entry.types[type].title}
          </AppText>
          {today && (
            <AppText variant="caption" color="textSecondary">
              {texts.dates.short(date, today)}
            </AppText>
          )}
        </View>
        {note && (
          <AppText variant="caption" color="textSecondary">
            {excerpt(note, MAX_LETTERS)}
          </AppText>
        )}
        {waiting && <Tag tone="waiting" icon={Clock3} text={texts.entry.waiting} />}
      </View>
      <Icon glyph={ChevronRight} color="outline" />
    </Pressable>
  )
}

const styles = StyleSheet.create({
  row: {
    minHeight: MIN_TOUCH_SIZE,
    minWidth: MIN_TOUCH_SIZE,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.m,
    borderRadius: RADIUS.field,
  },
  image: { alignSelf: 'flex-start', padding: SPACE.s, borderRadius: RADIUS.field },
  content: { flex: 1, gap: SPACE.xs },
  top: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    columnGap: SPACE.s,
  },
  title: { flexShrink: 1 },
})
