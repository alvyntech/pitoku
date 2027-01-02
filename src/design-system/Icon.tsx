import type { LucideIcon } from 'lucide-react-native'
import { useWindowDimensions } from 'react-native'

import type { Cor } from './tokens'
import { useCores } from './useColors'

type Props = {
  /** Importe de `lucide-react-native/icons/<nome>`, para não levar os outros ícones ao app. */
  desenho: LucideIcon
  cor?: Cor
  tamanho?: number
}

/** Acompanha o tamanho da fonte do sistema, até o dobro. É decorativo: o texto ao lado diz o mesmo. */
export function Icone({ desenho: Desenho, cor = 'texto', tamanho = 20 }: Props) {
  const cores = useCores()
  const { fontScale } = useWindowDimensions()

  return <Desenho color={cores[cor]} size={tamanho * Math.min(Math.max(fontScale, 1), 2)} />
}
