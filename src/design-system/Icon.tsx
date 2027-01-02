import type { LucideIcon } from 'lucide-react-native'
import { useWindowDimensions } from 'react-native'

import type { Color } from './tokens'
import { useColors } from './useColors'

type Props = {
  /** Importe de `lucide-react-native/icons/<nome>`, para não levar os outros ícones ao app. */
  glyph: LucideIcon
  color?: Color
  size?: number
}

/** Acompanha o tamanho da fonte do sistema, até o dobro. É decorativo: o texto ao lado diz o mesmo. */
export function Icon({ glyph: Glyph, color = 'text', size = 20 }: Props) {
  const colors = useColors()
  const { fontScale } = useWindowDimensions()

  return <Glyph color={colors[color]} size={size * Math.min(Math.max(fontScale, 1), 2)} />
}
