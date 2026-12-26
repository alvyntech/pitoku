import { ScrollView, StyleSheet } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { Texto } from '@/design-system/Texto'
import { ESPACO } from '@/design-system/tokens'
import { useCores } from '@/design-system/useCores'
import { useTextos } from '@/features/localidade/LocalidadeProvider'

export function TelaInicial() {
  const cores = useCores()
  const { inicio } = useTextos()

  return (
    <SafeAreaView style={[estilos.tela, { backgroundColor: cores.fundo }]}>
      <ScrollView contentContainerStyle={estilos.conteudo}>
        <Texto variante="marca" cabecalho>
          {inicio.titulo}
        </Texto>
        <Texto cor="textoSecundario">{inicio.descricao}</Texto>
      </ScrollView>
    </SafeAreaView>
  )
}

const estilos = StyleSheet.create({
  tela: { flex: 1 },
  conteudo: { flexGrow: 1, justifyContent: 'center', padding: ESPACO.gg, gap: ESPACO.p },
})
