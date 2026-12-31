import { useRouter } from 'expo-router'
import CircleQuestionMark from 'lucide-react-native/icons/circle-question-mark'
import Menu from 'lucide-react-native/icons/menu'
import Settings from 'lucide-react-native/icons/settings'
import { useState, type ReactElement, type ReactNode } from 'react'
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { Botao } from '@/design-system/Botao'
import { BotaoDeIcone } from '@/design-system/BotaoDeIcone'
import { FolhaInferior } from '@/design-system/FolhaInferior'
import { Texto } from '@/design-system/Texto'
import { ESPACO, TEXTO } from '@/design-system/tokens'
import { useCores } from '@/design-system/useCores'
import { useTextos } from '@/features/localidade/LocalidadeProvider'
import { Rodape } from './Rodape'

/** A partir daqui, o menu rola com a tela: preso no topo, deixaria pouco espaço entre ele e as abas. */
const LETRA_GRANDE = 1.5

type Props = {
  titulo: string
  /** Fica depois da área que rola, como o aviso com Desfazer. */
  rodape?: ReactNode
} & (
  | { children: ReactNode; lista?: undefined }
  /** Para uma lista longa, que rola sozinha. Ela recebe o título para pôr no começo. */
  | { lista: (titulo: ReactElement) => ReactNode; children?: undefined }
)

/** A moldura das quatro abas: menu no topo, título e conteúdo que rola. */
export function TelaDeAba({ titulo, children, lista, rodape }: Props) {
  const cores = useCores()
  const router = useRouter()
  const { navegacao } = useTextos()
  const topoRola = useWindowDimensions().fontScale >= LETRA_GRANDE
  const [menuAberto, setMenuAberto] = useState(false)

  const abrir = (rota: '/ajuda' | '/ajustes') => {
    setMenuAberto(false)
    router.navigate(rota)
  }

  const topo = (
    <View style={estilos.topo}>
      <BotaoDeIcone rotulo={navegacao.abrirMenu} icone={Menu} aoTocar={() => setMenuAberto(true)} />
      <Texto variante="secao" estilo={estilos.marca}>
        {navegacao.marca}
      </Texto>
    </View>
  )
  const cabecalho = (
    <>
      {topoRola && topo}
      <Texto variante="titulo" cabecalho>
        {titulo}
      </Texto>
    </>
  )

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[estilos.tela, { backgroundColor: cores.fundo }]}
    >
      {!topoRola && topo}
      {lista ? (
        lista(cabecalho)
      ) : (
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={estilos.conteudo}>
          {cabecalho}
          {children}
        </ScrollView>
      )}
      {rodape && <Rodape>{rodape}</Rodape>}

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
