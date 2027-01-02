import type { ReactNode } from 'react'
import { Text, type StyleProp, type TextStyle } from 'react-native'

import { TEXTO, type Cor, type VarianteDeTexto } from './tokens'
import { useCores } from './useColors'

type Props = {
  children: ReactNode
  variante?: VarianteDeTexto
  cor?: Cor
  /** Anunciado como título pelo leitor de tela. */
  cabecalho?: boolean
  estilo?: StyleProp<TextStyle>
  /** Para o Android ligar este texto ao campo que ele nomeia. */
  id?: string
}

export function Texto({
  children,
  variante = 'corpo',
  cor = 'texto',
  cabecalho = false,
  estilo,
  id,
}: Props) {
  const cores = useCores()

  return (
    <Text
      nativeID={id}
      accessibilityRole={cabecalho ? 'header' : undefined}
      style={[TEXTO[variante], { color: cores[cor] }, estilo]}
    >
      {children}
    </Text>
  )
}
