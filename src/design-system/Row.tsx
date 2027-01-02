import type { LucideIcon } from 'lucide-react-native'
import ChevronRight from 'lucide-react-native/icons/chevron-right'
import type { ReactNode } from 'react'
import { Platform, Pressable, StyleSheet, Switch, View } from 'react-native'

import { Icon } from './Icon'
import { AppText } from './AppText'
import { SPACE, MIN_TOUCH_SIZE } from './tokens'
import { useColors } from './useColors'

type Props = {
  name: string
  /** What is there now, such as the option chosen in Settings. */
  value?: string
  icon?: LucideIcon
} & (
  | {
      /** Opens something: the row gets the arrow. */
      onPress: () => void
      hint?: string
      /** For what erases. Say it in the `name` too: color is never the only sign. */
      danger?: boolean
    }
  | { checked: boolean; onChange: (checked: boolean) => void }
  /** With neither, the row only informs. `children` goes on the right side, with a name of its own. */
  | { children?: ReactNode }
)

/** A row of a `Group`. What does not fit beside the name, as with large text, goes under it. */
export function Row(props: Props) {
  const colors = useColors()
  const { name, value, icon } = props
  const opens = 'onPress' in props
  const danger = opens && props.danger
  const side =
    'checked' in props ? <Toggle {...props} /> : 'children' in props ? props.children : undefined
  const label = value ? `${name}, ${value}` : name

  const content = (
    <>
      {icon && <Icon glyph={icon} color={danger ? 'danger' : 'accent'} size={22} />}
      <View style={[styles.content, { borderColor: colors.separator }]}>
        <View style={styles.texts}>
          <AppText color={danger ? 'danger' : 'text'} style={styles.name}>
            {name}
          </AppText>
          {value && (
            <AppText variant="caption" color="textSecondary" style={styles.value}>
              {value}
            </AppText>
          )}
          {side && <View style={styles.side}>{side}</View>}
        </View>
        {opens && <Icon glyph={ChevronRight} color="textSecondary" size={16} />}
      </View>
    </>
  )

  if (opens || 'checked' in props)
    return (
      <Pressable
        {...(opens
          ? {
              accessibilityRole: 'button',
              accessibilityHint: props.hint,
              onPress: props.onPress,
            }
          : {
              accessibilityRole: 'switch',
              accessibilityState: { checked: props.checked },
              onPress: () => props.onChange(!props.checked),
            })}
        accessibilityLabel={label}
        style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.accentSubtle }]}
      >
        {content}
      </Pressable>
    )

  // Read at once, unless there is a control inside, which the screen reader has to reach.
  return (
    <View {...(!side && { accessible: true, accessibilityLabel: label })} style={styles.row}>
      {content}
    </View>
  )
}

/** The system switch, only to be seen: the whole row takes the press and speaks to the screen reader. */
function Toggle({ checked, onChange }: { checked: boolean; onChange: (checked: boolean) => void }) {
  const colors = useColors()

  return (
    <View pointerEvents="none" importantForAccessibility="no-hide-descendants">
      <Switch
        value={checked}
        // A physical keyboard can still reach it on Android.
        onValueChange={onChange}
        trackColor={{ true: colors.toggle, false: colors.outline }}
        ios_backgroundColor={colors.outline}
        // On iPhone it is already white, and setting it would take away the shadow.
        thumbColor={Platform.OS === 'ios' ? undefined : colors.textOnAction}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  row: {
    // In the first row, the group hides the one on top.
    minHeight: MIN_TOUCH_SIZE + 1,
    minWidth: MIN_TOUCH_SIZE,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.m,
    paddingLeft: SPACE.l,
  },
  content: {
    flex: 1,
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.s,
    paddingVertical: SPACE.s,
    paddingRight: SPACE.l,
    borderTopWidth: 1,
  },
  texts: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: SPACE.s,
  },
  name: { flexGrow: 1, flexShrink: 1 },
  value: { flexShrink: 1 },
  // If only the name could shrink, Yoga would squeeze it beside the control and never wrap the line.
  side: { flexShrink: 1 },
})
