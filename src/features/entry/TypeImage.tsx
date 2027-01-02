import { Image, useWindowDimensions } from 'react-native'

import type { EntryType } from '@/domain/entry'
import { IMAGES } from './images'

/** Grows with the text, up to double, like `Icon`. It is decoration: the text beside it says the same. */
export function TypeImage({ type, size }: { type: EntryType; size: number }) {
  const { fontScale } = useWindowDimensions()
  const side = size * Math.min(Math.max(fontScale, 1), 2)

  return (
    <Image
      source={IMAGES[type]}
      accessible={false}
      importantForAccessibility="no"
      style={{ width: side, height: side }}
    />
  )
}
