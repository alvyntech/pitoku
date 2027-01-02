import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { AppText } from '@/design-system/AppText'
import { SPACE, RADIUS, MIN_TOUCH_SIZE } from '@/design-system/tokens'
import { useColors } from '@/design-system/useColors'
import { ENTRY_TYPES, type EntryType } from '@/domain/entry'
import { useTextos } from '@/features/localidade/LocalidadeProvider'
import { DesenhoDoTipo } from './DesenhoDoTipo'

/** Largura de “encurtado”, a palavra mais longa dos botões, com a letra no tamanho normal. */
const PALAVRA_MAIS_LONGA = 66
const FOLGA_DO_BOTAO = 2 * (SPACE.xs + 1)

/** Só divisores de seis, para a última linha ficar completa. A base deixa espaço para os vãos. */
const COLUNAS = [
  { quantas: 6, base: '14%', larguraMinima: 600 },
  { quantas: 3, base: '30%', larguraMinima: 0 },
  { quantas: 2, base: '45%', larguraMinima: 0 },
] as const

type Props = {
  aoEscolher: (tipo: EntryType) => void
  /** O que acontece ao tocar em um tipo, para o leitor de tela. */
  dicas: Record<EntryType, string>
}

export function BotoesDeRegistro({ aoEscolher, dicas }: Props) {
  const cores = useColors()
  const { entry: registro } = useTextos()
  const { width, fontScale } = useWindowDimensions()
  const margens = useSafeAreaInsets()
  const largura = width - margens.left - margens.right - 2 * SPACE.l

  // Com letra grande há menos colunas, para não partir as palavras.
  const base =
    COLUNAS.find(
      ({ quantas, larguraMinima }) =>
        largura >= larguraMinima &&
        (largura - (quantas - 1) * SPACE.s) / quantas >=
          PALAVRA_MAIS_LONGA * fontScale + FOLGA_DO_BOTAO,
    )?.base ?? '100%'

  return (
    <View style={estilos.botoes}>
      {ENTRY_TYPES.map((tipo) => (
        <Pressable
          key={tipo}
          accessibilityRole="button"
          accessibilityHint={dicas[tipo]}
          onPress={() => aoEscolher(tipo)}
          style={({ pressed }) => [
            estilos.botao,
            {
              flexBasis: base,
              backgroundColor: pressed ? cores.accentSubtle : cores.card,
              borderColor: cores.outline,
            },
          ]}
        >
          <DesenhoDoTipo tipo={tipo} tamanho={40} />
          <AppText variant="tag" style={estilos.nome}>
            {registro.types[tipo].name}
          </AppText>
        </Pressable>
      ))}
    </View>
  )
}

const estilos = StyleSheet.create({
  botoes: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACE.s },
  botao: {
    flexGrow: 1,
    minHeight: MIN_TOUCH_SIZE,
    minWidth: MIN_TOUCH_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACE.s,
    paddingVertical: SPACE.m,
    paddingHorizontal: SPACE.xs,
    borderWidth: 1,
    borderRadius: RADIUS.button,
  },
  nome: { textAlign: 'center' },
})
