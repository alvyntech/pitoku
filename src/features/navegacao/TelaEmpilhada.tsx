import { useRouter } from 'expo-router'
import ArrowLeft from 'lucide-react-native/icons/arrow-left'
import X from 'lucide-react-native/icons/x'
import type { ReactNode } from 'react'
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { IconButton } from '@/design-system/IconButton'
import { AppText } from '@/design-system/AppText'
import { SPACE } from '@/design-system/tokens'
import { useColors } from '@/design-system/useColors'
import { useTextos } from '@/features/localidade/LocalidadeProvider'
import { Rodape } from './Rodape'

type Props = {
  titulo: string
  children: ReactNode
  /** Para a tela que sobe por cima das outras: troca a seta por um X. */
  modal?: boolean
  /** Fica depois da área que rola, como o aviso com Desfazer. */
  rodape?: ReactNode
}

/** A moldura das telas que abrem por cima das abas, com o botão de voltar. */
export function TelaEmpilhada({ titulo, children, modal = false, rodape }: Props) {
  const cores = useColors()
  const router = useRouter()
  const { navigation: navegacao } = useTextos()

  const voltar = () => (router.canGoBack() ? router.back() : router.replace('/'))

  return (
    <SafeAreaView style={[estilos.tela, { backgroundColor: cores.background }]}>
      {/* No iPhone, quem abre espaço para o teclado é a própria ScrollView. */}
      <KeyboardAvoidingView
        behavior="padding"
        enabled={Platform.OS === 'android'}
        // O gesto de voltar do VoiceOver, um Z com dois dedos. A saída com texto não guardado pergunta antes.
        onAccessibilityEscape={voltar}
        // Sem fundo nem borda, o React Native descartaria esta view no iPhone, e o gesto junto.
        collapsable={false}
        style={estilos.tela}
      >
        <View style={estilos.topo}>
          <IconButton
            label={modal ? navegacao.close : navegacao.back}
            icon={modal ? X : ArrowLeft}
            onPress={voltar}
          />
        </View>
        <ScrollView
          automaticallyAdjustKeyboardInsets
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={estilos.conteudo}
        >
          <AppText variant="title" header>
            {titulo}
          </AppText>
          {children}
        </ScrollView>
        {rodape && <Rodape>{rodape}</Rodape>}
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const estilos = StyleSheet.create({
  tela: { flex: 1 },
  topo: { flexDirection: 'row', paddingHorizontal: SPACE.s, paddingVertical: SPACE.xs },
  conteudo: { padding: SPACE.l, gap: SPACE.l },
})
