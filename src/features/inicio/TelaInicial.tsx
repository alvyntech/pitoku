import { ScrollView, StyleSheet, Text, useColorScheme } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { FUNDO } from '@/features/abertura/fundo'
import { useTextos } from '@/features/localidade/LocalidadeProvider'

// Cores de docs/design/branding/README.md. Os tokens do app substituem estes valores.
const CORES = {
  claro: { fundo: FUNDO.claro, texto: '#201c3e', textoSecundario: '#676782' },
  escuro: { fundo: FUNDO.escuro, texto: '#f4f3ff', textoSecundario: '#b5b4cf' },
}

export function TelaInicial() {
  const cores = useColorScheme() === 'dark' ? CORES.escuro : CORES.claro
  const { inicio } = useTextos()

  return (
    <SafeAreaView style={[estilos.tela, { backgroundColor: cores.fundo }]}>
      <ScrollView contentContainerStyle={estilos.conteudo}>
        <Text accessibilityRole="header" style={[estilos.titulo, { color: cores.texto }]}>
          {inicio.titulo}
        </Text>
        <Text style={[estilos.texto, { color: cores.textoSecundario }]}>{inicio.descricao}</Text>
      </ScrollView>
    </SafeAreaView>
  )
}

const estilos = StyleSheet.create({
  tela: { flex: 1 },
  conteudo: { flexGrow: 1, justifyContent: 'center', padding: 24, gap: 8 },
  titulo: { fontSize: 32, fontWeight: '700' },
  texto: { fontSize: 17, lineHeight: 25 },
})
