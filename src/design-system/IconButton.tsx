import type { LucideIcon } from 'lucide-react-native'
import { Pressable, StyleSheet } from 'react-native'

import { Icon } from './Icon'
import { RADIUS, MIN_TOUCH_SIZE, type Color } from './tokens'
import { useColors } from './useColors'

type Props = {
  /** Read by the screen reader. Sighted people see only the icon, so use one that everyone knows. */
  label: string
  icon: LucideIcon
  onPress: () => void
  color?: Color
  background?: Color
  pressedColor?: Color
}

export function IconButton({
  label,
  icon,
  onPress,
  color = 'textSecondary',
  background,
  pressedColor = 'accentSubtle',
}: Props) {
  const colors = useColors()

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        background && { backgroundColor: colors[background] },
        pressed && { backgroundColor: colors[pressedColor] },
      ]}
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
