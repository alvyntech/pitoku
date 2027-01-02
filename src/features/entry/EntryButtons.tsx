import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { AppText } from '@/design-system/AppText'
import { SPACE, RADIUS, MIN_TOUCH_SIZE } from '@/design-system/tokens'
import { useColors } from '@/design-system/useColors'
import { ENTRY_TYPES, type EntryType } from '@/domain/entry'
import { useTexts } from '@/features/region/RegionProvider'
import { TypeImage } from './TypeImage'

/** Width of “encurtado”, the longest word in the buttons, at the normal text size. */
const LONGEST_WORD = 66
const BUTTON_SLACK = 2 * (SPACE.xs + 1)

/** Only divisors of six, so that the last row is full. The basis leaves room for the gaps. */
const COLUMNS = [
  { count: 6, basis: '14%', minWidth: 600 },
  { count: 3, basis: '30%', minWidth: 0 },
  { count: 2, basis: '45%', minWidth: 0 },
] as const

type Props = {
  onSelect: (type: EntryType) => void
  /** What happens when a type is pressed, for the screen reader. */
  hints: Record<EntryType, string>
}

export function EntryButtons({ onSelect, hints }: Props) {
  const colors = useColors()
  const { entry } = useTexts()
  const { width, fontScale } = useWindowDimensions()
  const insets = useSafeAreaInsets()
  const availableWidth = width - insets.left - insets.right - 2 * SPACE.l

  // With large text there are fewer columns, so that words do not break.
  const basis =
    COLUMNS.find(
      ({ count, minWidth }) =>
        availableWidth >= minWidth &&
        (availableWidth - (count - 1) * SPACE.s) / count >= LONGEST_WORD * fontScale + BUTTON_SLACK,
    )?.basis ?? '100%'

  return (
    <View style={styles.buttons}>
      {ENTRY_TYPES.map((type) => (
        <Pressable
          key={type}
          accessibilityRole="button"
          accessibilityHint={hints[type]}
          onPress={() => onSelect(type)}
          style={({ pressed }) => [
            styles.button,
            {
              flexBasis: basis,
              backgroundColor: pressed ? colors.accentSubtle : colors.card,
              borderColor: colors.outline,
            },
          ]}
        >
          <TypeImage type={type} size={40} />
          <AppText variant="tag" style={styles.name}>
            {entry.types[type].name}
          </AppText>
        </Pressable>
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACE.s },
  button: {
    flexGrow: 1,
    minHeight: MIN_TOUCH_SIZE,
    minWidth: MIN_TOUCH_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACE.s,
    paddingVertical: SPACE.m,
    paddingHorizontal: SPACE.xs,
    borderWidth: 1,
    borderRadius: RADIUS.button,
  },
  name: { textAlign: 'center' },
})
