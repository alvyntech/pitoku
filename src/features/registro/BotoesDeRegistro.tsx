import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { Texto } from '@/design-system/Texto'
import { ESPACO, RAIO, TOQUE_MINIMO } from '@/design-system/tokens'
import { useCores } from '@/design-system/useCores'
import { TIPOS_DE_REGISTRO, type TipoDeRegistro } from '@/domain/registro'
import { useTextos } from '@/features/localidade/LocalidadeProvider'
import { DesenhoDoTipo } from './DesenhoDoTipo'

/** Largura de “encurtado”, a palavra mais longa dos botões, com a letra no tamanho normal. */
const PALAVRA_MAIS_LONGA = 66
const FOLGA_DO_BOTAO = 2 * (ESPACO.pp + 1)

/** Só divisores de seis, para a última linha ficar completa. A base deixa espaço para os vãos. */
const COLUNAS = [
  { quantas: 6, base: '14%', larguraMinima: 600 },
  { quantas: 3, base: '30%', larguraMinima: 0 },
  { quantas: 2, base: '45%', larguraMinima: 0 },
] as const

type Props = {
  aoEscolher: (tipo: TipoDeRegistro) => void
  /** O que acontece ao tocar em um tipo, para o leitor de tela. */
  dicas: Record<TipoDeRegistro, string>
}

export function BotoesDeRegistro({ aoEscolher, dicas }: Props) {
  const cores = useCores()
  const { registro } = useTextos()
  const { width, fontScale } = useWindowDimensions()
  const margens = useSafeAreaInsets()
  const largura = width - margens.left - margens.right - 2 * ESPACO.g

  // Com letra grande há menos colunas, para não partir as palavras.
  const base =
    COLUNAS.find(
      ({ quantas, larguraMinima }) =>
        largura >= larguraMinima &&
        (largura - (quantas - 1) * ESPACO.p) / quantas >=
          PALAVRA_MAIS_LONGA * fontScale + FOLGA_DO_BOTAO,
    )?.base ?? '100%'

  return (
    <View style={estilos.botoes}>
      {TIPOS_DE_REGISTRO.map((tipo) => (
        <Pressable
          key={tipo}
          accessibilityRole="button"
          accessibilityHint={dicas[tipo]}
          onPress={() => aoEscolher(tipo)}
          style={({ pressed }) => [
            estilos.botao,
            {
              flexBasis: base,
              backgroundColor: pressed ? cores.destaqueSuave : cores.cartao,
              borderColor: cores.contorno,
            },
          ]}
        >
          <DesenhoDoTipo tipo={tipo} tamanho={40} />
          <Texto variante="etiqueta" estilo={estilos.nome}>
            {registro.tipos[tipo].nome}
          </Texto>
        </Pressable>
      ))}
    </View>
  )
}

const estilos = StyleSheet.create({
  botoes: { flexDirection: 'row', flexWrap: 'wrap', gap: ESPACO.p },
  botao: {
    flexGrow: 1,
    minHeight: TOQUE_MINIMO,
    minWidth: TOQUE_MINIMO,
    alignItems: 'center',
    justifyContent: 'center',
    gap: ESPACO.p,
    paddingVertical: ESPACO.m,
    paddingHorizontal: ESPACO.pp,
    borderWidth: 1,
    borderRadius: RAIO.botao,
  },
  nome: { textAlign: 'center' },
})
