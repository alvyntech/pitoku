import type { ReactNode } from 'react'
import { Text, type StyleProp, type TextStyle } from 'react-native'

import { TEXTO, type Cor, type VarianteDeTexto } from './tokens'
import { useCores } from './useCores'

type Props = {
  children: ReactNode
  variante?: VarianteDeTexto
  cor?: Cor
  /** Anunciado como título pelo leitor de tela. */
  cabecalho?: boolean
  estilo?: StyleProp<TextStyle>
}

export function Texto({
  children,
  variante = 'corpo',
  cor = 'texto',
  cabecalho = false,
  estilo,
}: Props) {
  const cores = useCores()

  return (
    <Text
      accessibilityRole={cabecalho ? 'header' : undefined}
      style={[TEXTO[variante], { color: cores[cor] }, estilo]}
    >
      {children}
    </Text>
  )
}
