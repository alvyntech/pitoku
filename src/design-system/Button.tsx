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

// Em vez de esmaecer o botão todo, que deixaria o texto difícil de ler.
const DISABLED: Appearance = {
  background: 'subtle',
  pressedBackground: 'subtle',
  text: 'textSecondary',
}

type Props = {
  label: string
  /** O nome para o leitor de tela, quando o `label` se repete na tela. Comece pelo próprio `label`. */
  a11yLabel?: string
  onPress: () => void
  variant?: keyof typeof VARIANTS
  icon?: LucideIcon
  disabled?: boolean
  /** Esperando algo terminar. Também não responde ao toque; diga o que acontece no `label`. */
  busy?: boolean
  /** O que acontece ao tocar, quando o rótulo não basta para quem usa leitor de tela. */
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
        // No iPhone, o React Native diria “busy”, em inglês. Lá, o `label` já conta o que acontece.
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
    // Em uma linha que quebra, com letra grande, o botão passaria da borda da tela.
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
