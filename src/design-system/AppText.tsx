import type { ReactNode } from 'react'
import { Text, type StyleProp, type TextStyle } from 'react-native'

import { TYPOGRAPHY, type Color, type TextVariant } from './tokens'
import { useColors } from './useColors'

type Props = {
  children: ReactNode
  variant?: TextVariant
  color?: Color
  /** Anunciado como título pelo leitor de tela. */
  header?: boolean
  style?: StyleProp<TextStyle>
  /** Para o Android ligar este texto ao campo que ele nomeia. */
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
      style={[TYPOGRAPHY[variant], { color: colors[color] }, style]}
    >
      {children}
    </Text>
  )
}
