import type { LucideIcon } from 'lucide-react-native'
import { useWindowDimensions } from 'react-native'

import type { Color } from './tokens'
import { useColors } from './useColors'

type Props = {
  /** Import it from `lucide-react-native/icons/<name>`, to keep the other icons out of the app. */
  glyph: LucideIcon
  color?: Color
  size?: number
}

/** Follows the system font size, up to double. It is decorative: the text next to it says the same. */
export function Icon({ glyph: Glyph, color = 'text', size = 20 }: Props) {
  const colors = useColors()
  const { fontScale } = useWindowDimensions()

  return <Glyph color={colors[color]} size={size * Math.min(Math.max(fontScale, 1), 2)} />
}
