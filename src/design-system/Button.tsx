import type { LucideIcon } from 'lucide-react-native'
import { Platform, Pressable, StyleSheet } from 'react-native'

import { Icon } from './Icon'
import { AppText } from './AppText'
import { SPACE, RADIUS, MIN_TOUCH_SIZE, type Color } from './tokens'
import { useColors } from './useColors'

type Appearance = { background?: Color; pressedBackground: Color; text: Color; border?: Color }

const VARIANTS = {
  primary: { background: 'action', pressedBackground: 'actionPressed', text: 'textOnAction' },
  secondary: {
    background: 'card',
    pressedBackground: 'accentSubtle',
    text: 'accent',
    border: 'outline',
  },
  text: { pressedBackground: 'accentSubtle', text: 'accent' },
  danger: {
    background: 'actionDanger',
    pressedBackground: 'actionDangerPressed',
    text: 'textOnAction',
  },
} satisfies Record<string, Appearance>

// Instead of fading the whole button, which would make the text hard to read.
const DISABLED: Appearance = {
  background: 'subtle',
  pressedBackground: 'subtle',
  text: 'textSecondary',
}

type Props = {
  label: string
  /** The name for the screen reader, when the `label` is repeated on the screen. Start with the `label`. */
  a11yLabel?: string
  onPress: () => void
  variant?: keyof typeof VARIANTS
  icon?: LucideIcon
  disabled?: boolean
  /** Waiting for something to finish. It does not respond to touch either; say what is happening in the `label`. */
  busy?: boolean
  /** What happens on tap, when the label is not enough for people who use a screen reader. */
  hint?: string
}

export function Button({
  label,
  a11yLabel,
  onPress,
  variant = 'primary',
  icon,
  disabled = false,
  busy = false,
  hint,
}: Props) {
  const colors = useColors()
  const idle = disabled || busy
  const { background, pressedBackground, text, border }: Appearance = idle
    ? DISABLED
    : VARIANTS[variant]

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={a11yLabel}
      accessibilityHint={hint}
      accessibilityState={{
        disabled: idle,
        // On iPhone, React Native would say “busy”, in English. There, the `label` already tells what is happening.
        busy: Platform.OS === 'ios' ? undefined : busy,
      }}
      disabled={idle}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        background && { backgroundColor: colors[background] },
        border && { borderWidth: 1, borderColor: colors[border] },
        pressed && { backgroundColor: colors[pressedBackground] },
      ]}
    >
      {icon && <Icon glyph={icon} color={text} />}
      <AppText variant="label" color={text} style={styles.label}>
        {label}
      </AppText>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  button: {
    minHeight: MIN_TOUCH_SIZE,
    minWidth: MIN_TOUCH_SIZE,
    // In a row that wraps, with large text, the button would go past the edge of the screen.
    maxWidth: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACE.s,
    paddingVertical: SPACE.m,
    paddingHorizontal: SPACE.l,
    borderRadius: RADIUS.button,
  },
  label: { flexShrink: 1, textAlign: 'center' },
})
