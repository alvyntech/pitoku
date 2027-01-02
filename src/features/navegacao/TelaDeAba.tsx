import { useRouter } from 'expo-router'
import CircleQuestionMark from 'lucide-react-native/icons/circle-question-mark'
import Menu from 'lucide-react-native/icons/menu'
import Settings from 'lucide-react-native/icons/settings'
import { useState, type ReactElement, type ReactNode } from 'react'
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { Button } from '@/design-system/Button'
import { IconButton } from '@/design-system/IconButton'
import { Sheet } from '@/design-system/Sheet'
import { AppText } from '@/design-system/AppText'
import { SPACE, TYPOGRAPHY } from '@/design-system/tokens'
import { useColors } from '@/design-system/useColors'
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
  const cores = useColors()
  const router = useRouter()
  const { navigation: navegacao } = useTextos()
  const topoRola = useWindowDimensions().fontScale >= LETRA_GRANDE
  const [menuAberto, setMenuAberto] = useState(false)

  const abrir = (rota: '/ajuda' | '/ajustes') => {
    setMenuAberto(false)
    router.navigate(rota)
  }

  const topo = (
    <View style={estilos.topo}>
      <IconButton label={navegacao.openMenu} icon={Menu} onPress={() => setMenuAberto(true)} />
      <AppText variant="section" style={estilos.marca}>
        {navegacao.brand}
      </AppText>
    </View>
  )
  const cabecalho = (
    <>
      {topoRola && topo}
      <AppText variant="title" header>
        {titulo}
      </AppText>
    </>
  )

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[estilos.tela, { backgroundColor: cores.background }]}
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

      <Sheet
        visible={menuAberto}
        title={navegacao.menu}
        closeText={navegacao.closeMenu}
        onClose={() => setMenuAberto(false)}
      >
        <Button
          variant="secondary"
          icon={CircleQuestionMark}
          label={navegacao.help}
          onPress={() => abrir('/ajuda')}
        />
        <Button
          variant="secondary"
          icon={Settings}
          label={navegacao.settings}
          onPress={() => abrir('/ajustes')}
        />
      </Sheet>
    </SafeAreaView>
  )
}

const estilos = StyleSheet.create({
  tela: { flex: 1 },
  topo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.xs,
    paddingHorizontal: SPACE.s,
    paddingVertical: SPACE.xs,
  },
  marca: {
    flexShrink: 1,
    fontFamily: TYPOGRAPHY.brand.fontFamily,
    fontWeight: TYPOGRAPHY.brand.fontWeight,
  },
  conteudo: { padding: SPACE.l, gap: SPACE.l },
})
