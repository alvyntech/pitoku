import { useRouter } from 'expo-router'
import CircleQuestionMark from 'lucide-react-native/icons/circle-question-mark'
import Menu from 'lucide-react-native/icons/menu'
import Settings from 'lucide-react-native/icons/settings'
import { useState, type ReactNode } from 'react'
import { ScrollView, StyleSheet, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { Botao } from '@/design-system/Botao'
import { BotaoDeIcone } from '@/design-system/BotaoDeIcone'
import { FolhaInferior } from '@/design-system/FolhaInferior'
import { Texto } from '@/design-system/Texto'
import { ESPACO, TEXTO } from '@/design-system/tokens'
import { useCores } from '@/design-system/useCores'
import { useTextos } from '@/features/localidade/LocalidadeProvider'

type Props = {
  titulo: string
  children: ReactNode
  /** Fica depois da área que rola, como o aviso com Desfazer. */
  rodape?: ReactNode
}

/** A moldura das quatro abas: menu no topo, título e conteúdo que rola. */
export function TelaDeAba({ titulo, children, rodape }: Props) {
  const cores = useCores()
  const router = useRouter()
  const { navegacao } = useTextos()
  const [menuAberto, setMenuAberto] = useState(false)

  const abrir = (rota: '/ajuda' | '/ajustes') => {
    setMenuAberto(false)
    router.navigate(rota)
  }

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[estilos.tela, { backgroundColor: cores.fundo }]}
    >
      <View style={estilos.topo}>
        <BotaoDeIcone
          rotulo={navegacao.abrirMenu}
          icone={Menu}
          aoTocar={() => setMenuAberto(true)}
        />
        <Texto variante="secao" estilo={estilos.marca}>
          {navegacao.marca}
        </Texto>
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={estilos.conteudo}>
        <Texto variante="titulo" cabecalho>
          {titulo}
        </Texto>
        {children}
      </ScrollView>
      {rodape}

      <FolhaInferior
        visivel={menuAberto}
        titulo={navegacao.menu}
        textoFechar={navegacao.fecharMenu}
        aoFechar={() => setMenuAberto(false)}
      >
        <Botao
          tipo="secundario"
          icone={CircleQuestionMark}
          rotulo={navegacao.ajuda}
          aoTocar={() => abrir('/ajuda')}
        />
        <Botao
          tipo="secundario"
          icone={Settings}
          rotulo={navegacao.ajustes}
          aoTocar={() => abrir('/ajustes')}
        />
      </FolhaInferior>
    </SafeAreaView>
  )
}

const estilos = StyleSheet.create({
  tela: { flex: 1 },
  topo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ESPACO.pp,
    paddingHorizontal: ESPACO.p,
    paddingVertical: ESPACO.pp,
  },
  marca: {
    flexShrink: 1,
    fontFamily: TEXTO.marca.fontFamily,
    fontWeight: TEXTO.marca.fontWeight,
  },
  conteudo: { padding: ESPACO.g, gap: ESPACO.g },
})
