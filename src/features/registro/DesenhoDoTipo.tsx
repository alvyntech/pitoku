import { Image, useWindowDimensions } from 'react-native'

import type { TipoDeRegistro } from '@/domain/registro'
import { DESENHOS } from './desenhos'

/** Cresce com a letra, até o dobro, como o `Icone`. É enfeite: o texto ao lado diz o mesmo. */
export function DesenhoDoTipo({ tipo, tamanho }: { tipo: TipoDeRegistro; tamanho: number }) {
  const { fontScale } = useWindowDimensions()
  const lado = tamanho * Math.min(Math.max(fontScale, 1), 2)

  return (
    <Image
      source={DESENHOS[tipo]}
      accessible={false}
      importantForAccessibility="no"
      style={{ width: lado, height: lado }}
    />
  )
}
