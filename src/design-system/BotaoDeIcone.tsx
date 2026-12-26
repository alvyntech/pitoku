import type { LucideIcon } from 'lucide-react-native'
import { Pressable, StyleSheet } from 'react-native'

import { Icone } from './Icone'
import { RAIO, TOQUE_MINIMO, type Cor } from './tokens'
import { useCores } from './useCores'

type Props = {
  /** Lido pelo leitor de tela. Quem enxerga vê só o ícone, então use um que todos conheçam. */
  rotulo: string
  icone: LucideIcon
  aoTocar: () => void
  cor?: Cor
  corAoTocar?: Cor
}

export function BotaoDeIcone({
  rotulo,
  icone,
  aoTocar,
  cor = 'textoSecundario',
  corAoTocar = 'destaqueSuave',
}: Props) {
  const cores = useCores()

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={rotulo}
      onPress={aoTocar}
      style={({ pressed }) => [estilos.botao, pressed && { backgroundColor: cores[corAoTocar] }]}
    >
      <Icone desenho={icone} cor={cor} tamanho={22} />
    </Pressable>
  )
}

const estilos = StyleSheet.create({
  botao: {
    minHeight: TOQUE_MINIMO,
    minWidth: TOQUE_MINIMO,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RAIO.botao,
  },
})
