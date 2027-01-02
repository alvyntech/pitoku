import { Stack, useRouter } from 'expo-router'
import { useHeaderHeight } from 'expo-router/react-navigation'
import type { ReactElement, ReactNode } from 'react'
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { SPACE } from '@/design-system/tokens'
import { useColors } from '@/design-system/useColors'
import { Footer } from './Footer'

/** On iPhone, makes room for the header, which the content passes under. */
const SCROLL = {
  contentInsetAdjustmentBehavior: 'automatic',
  keyboardShouldPersistTaps: 'handled',
} as const

type Props = {
  title: string
  /** The buttons of the header: `TabActions` or `CloseButton`. */
  header?: ReactNode
  /** For the routes outside `(tabs)`: nothing below them reserves the space of the system bar. */
  overTabs?: boolean
  /** Comes after the scrolling area, such as the notice with Undo. */
  footer?: ReactNode
} & (
  | { children: ReactNode; list?: undefined }
  /** For a long list, which scrolls on its own. It receives the props that every scroll has. */
  | { list: (scroll: typeof SCROLL) => ReactElement; children?: undefined }
)

/**
 * What goes under the system header. The title only shrinks, and the glass only works, if the
 * scrolling area is the first native view at every level: nothing may be drawn before it, and no
 * view around it may be flattened.
 */
export function Screen({ title, header, overTabs = false, footer, children, list }: Props) {
  const colors = useColors()
  const router = useRouter()
  const headerHeight = useHeaderHeight()

  return (
    <SafeAreaView
      edges={overTabs ? ['bottom', 'left', 'right'] : ['left', 'right']}
      style={[styles.screen, { backgroundColor: colors.background }]}
    >
      {/* On iPhone, the ScrollView itself makes room for the keyboard. */}
      <KeyboardAvoidingView
        behavior="padding"
        enabled={overTabs && Platform.OS === 'android'}
        // The keyboard is measured from the top of the window, and this view starts under the header.
        keyboardVerticalOffset={headerHeight}
        // The VoiceOver back gesture, a Z with two fingers. Leaving with unsaved text asks first.
        // Inside the tabs there is no text to lose, and the system takes care of it.
        onAccessibilityEscape={overTabs ? router.back : undefined}
        collapsable={false}
        style={styles.screen}
      >
        {/* These only set up the header, and draw nothing here. */}
        <Stack.Screen options={{ title }} />
        {header}
        {list ? (
          list(SCROLL)
        ) : (
          <ScrollView
            {...SCROLL}
            automaticallyAdjustKeyboardInsets
            contentContainerStyle={styles.content}
          >
            {children}
          </ScrollView>
        )}
        {footer && <Footer overTabs={overTabs}>{footer}</Footer>}
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: SPACE.l, gap: SPACE.l },
})
