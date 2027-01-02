import { Image, useWindowDimensions } from 'react-native'

import type { EntryType } from '@/domain/entry'
import { IMAGES } from './images'

/** Cresce com a letra, até o dobro, como o `Icon`. É enfeite: o texto ao lado diz o mesmo. */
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
