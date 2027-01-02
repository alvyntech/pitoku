import type { ReactNode } from 'react'
import { Text, type StyleProp, type TextStyle } from 'react-native'

import { typography, type Color, type TextVariant } from './tokens'
import { useColors } from './useColors'

type Props = {
  children: ReactNode
  variant?: TextVariant
  color?: Color
  /** Announced as a heading by the screen reader. */
  header?: boolean
  style?: StyleProp<TextStyle>
  /** Lets Android link this text to the field it names. */
  id?: string
}

export function AppText({
  children,
  variant = 'body',
  color = 'text',
  header = false,
  style,
  id,
}: Props) {
  const colors = useColors()

  return (
    <Text
      nativeID={id}
      accessibilityRole={header ? 'header' : undefined}
      style={[typography()[variant], { color: colors[color] }, style]}
    >
      {children}
    </Text>
  )
}
