import type { LucideIcon } from 'lucide-react-native'
import { Pressable, StyleSheet } from 'react-native'

import { Icon } from './Icon'
import { RADIUS, MIN_TOUCH_SIZE, type Color } from './tokens'
import { useColors } from './useColors'

type Props = {
  /** Lido pelo leitor de tela. Quem enxerga vê só o ícone, então use um que todos conheçam. */
  label: string
  icon: LucideIcon
  onPress: () => void
  color?: Color
  pressedColor?: Color
}

export function IconButton({
  label,
  icon,
  onPress,
  color = 'textSecondary',
  pressedColor = 'accentSubtle',
}: Props) {
  const colors = useColors()

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.button, pressed && { backgroundColor: colors[pressedColor] }]}
    >
      <Icon glyph={icon} color={color} size={22} />
    </Pressable>
  )
}

const styles = StyleSheet.create({
  button: {
    minHeight: MIN_TOUCH_SIZE,
    minWidth: MIN_TOUCH_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.button,
  },
})
