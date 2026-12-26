import { Pressable, ScrollView, StyleSheet, Text, useColorScheme } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import type { FalhaAoAbrir } from '@/data/banco/abertura'
import { FUNDO } from '@/features/abertura/fundo'
import { useTextos } from '@/features/localidade/LocalidadeProvider'

// Cores de docs/design/branding/README.md. Os tokens do app substituem estes valores.
const CORES = {
  claro: { fundo: FUNDO.claro, texto: '#201c3e', textoSecundario: '#676782' },
  escuro: { fundo: FUNDO.escuro, texto: '#f4f3ff', textoSecundario: '#b5b4cf' },
}

interface Props {
  falha: FalhaAoAbrir
  tentando: boolean
  aoTentarDeNovo: () => void
}

export function TelaBancoIndisponivel({ falha, tentando, aoTentarDeNovo }: Props) {
  const cores = useColorScheme() === 'dark' ? CORES.escuro : CORES.claro
  const { banco } = useTextos()
  const { titulo, paragrafos } = banco.falhas[falha]

  return (
    <SafeAreaView style={[estilos.tela, { backgroundColor: cores.fundo }]}>
      <ScrollView contentContainerStyle={estilos.conteudo}>
        <Text accessibilityRole="header" style={[estilos.titulo, { color: cores.texto }]}>
          {titulo}
        </Text>
        {paragrafos.map((paragrafo) => (
          <Text key={paragrafo} style={[estilos.texto, { color: cores.textoSecundario }]}>
            {paragrafo}
          </Text>
        ))}
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: tentando, busy: tentando }}
          disabled={tentando}
          onPress={aoTentarDeNovo}
          style={[estilos.botao, { backgroundColor: cores.texto }]}
        >
          <Text style={[estilos.textoDoBotao, { color: cores.fundo }]}>
            {tentando ? banco.tentando : banco.tentarDeNovo}
          </Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  )
}

const estilos = StyleSheet.create({
  tela: { flex: 1 },
  conteudo: { flexGrow: 1, justifyContent: 'center', padding: 24, gap: 12 },
  titulo: { fontSize: 26, fontWeight: '700' },
  texto: { fontSize: 17, lineHeight: 25 },
  botao: {
    minHeight: 48,
    marginTop: 12,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textoDoBotao: { fontSize: 17, fontWeight: '600' },
})
