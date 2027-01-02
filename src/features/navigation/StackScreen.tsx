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
  /** For the screen that slides up over the others: replaces the arrow with an X. */
  modal?: boolean
  /** Comes after the scrolling area, such as the notice with Undo. */
  footer?: ReactNode
}

/** The frame of the screens that open over the tabs, with the back button. */
export function StackScreen({ title, children, modal = false, footer }: Props) {
  const colors = useColors()
  const router = useRouter()
  const { navigation } = useTexts()

  const back = () => (router.canGoBack() ? router.back() : router.replace('/'))

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.background }]}>
      {/* On iPhone, the ScrollView itself makes room for the keyboard. */}
      <KeyboardAvoidingView
        behavior="padding"
        enabled={Platform.OS === 'android'}
        // The VoiceOver back gesture, a Z with two fingers. Leaving with unsaved text asks first.
        onAccessibilityEscape={back}
        // With no background or border, React Native would drop this view on iPhone, and the
        // gesture with it.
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
