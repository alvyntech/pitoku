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
import { useTexts } from '@/features/region/RegionProvider'
import { Footer } from './Footer'

type Props = {
  title: string
  children: ReactNode
  /** Para a tela que sobe por cima das outras: troca a seta por um X. */
  modal?: boolean
  /** Fica depois da área que rola, como o aviso com Desfazer. */
  footer?: ReactNode
}

/** A moldura das telas que abrem por cima das abas, com o botão de voltar. */
export function StackScreen({ title, children, modal = false, footer }: Props) {
  const colors = useColors()
  const router = useRouter()
  const { navigation } = useTexts()

  const back = () => (router.canGoBack() ? router.back() : router.replace('/'))

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.background }]}>
      {/* No iPhone, quem abre espaço para o teclado é a própria ScrollView. */}
      <KeyboardAvoidingView
        behavior="padding"
        enabled={Platform.OS === 'android'}
        // O gesto de voltar do VoiceOver, um Z com dois dedos. A saída com texto não guardado pergunta antes.
        onAccessibilityEscape={back}
        // Sem fundo nem borda, o React Native descartaria esta view no iPhone, e o gesto junto.
        collapsable={false}
        style={styles.screen}
      >
        <View style={styles.top}>
          <IconButton
            label={modal ? navigation.close : navigation.back}
            icon={modal ? X : ArrowLeft}
            onPress={back}
          />
        </View>
        <ScrollView
          automaticallyAdjustKeyboardInsets
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.content}
        >
          <AppText variant="title" header>
            {title}
          </AppText>
          {children}
        </ScrollView>
        {footer && <Footer>{footer}</Footer>}
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  top: { flexDirection: 'row', paddingHorizontal: SPACE.s, paddingVertical: SPACE.xs },
  content: { padding: SPACE.l, gap: SPACE.l },
})
