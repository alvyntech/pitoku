import X from 'lucide-react-native/icons/x'
import type { ReactNode } from 'react'
import { KeyboardAvoidingView, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context'

import { IconButton } from './IconButton'
import { AppText } from './AppText'
import { SPACE, RADIUS } from './tokens'
import { useColors } from './useColors'
import { useReduceMotion } from './useReduceMotion'

type Props = {
  visible: boolean
  title: string
  closeText: string
  /** Also called by a tap outside the sheet and by the Android Back button. */
  onClose: () => void
  children: ReactNode
}

export function Sheet({ visible, onClose, ...panel }: Props) {
  const reduceMotion = useReduceMotion()

  return (
    <Modal
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      visible={visible}
      animationType={reduceMotion ? 'none' : 'fade'}
      supportedOrientations={['portrait', 'portrait-upside-down', 'landscape']}
      onRequestClose={onClose}
    >
      {/* The sheet covers the tab bar, which is in the insets of a tab on iPhone. These are the ones of the window. */}
      <SafeAreaProvider>
        <Panel onClose={onClose} {...panel} />
      </SafeAreaProvider>
    </Modal>
  )
}

function Panel({ title, closeText, onClose, children }: Omit<Props, 'visible'>) {
  const colors = useColors()
  const insets = useSafeAreaInsets()

  return (
    <KeyboardAvoidingView
      behavior="padding"
      style={[styles.screen, { paddingTop: insets.top + SPACE.xxl }]}
    >
      {/* Hidden from the screen reader, which already has the close button. */}
      <Pressable
        accessible={false}
        importantForAccessibility="no"
        onPress={onClose}
        style={[StyleSheet.absoluteFill, { backgroundColor: colors.veil }]}
      />
      <View
        accessibilityViewIsModal
        onAccessibilityEscape={onClose}
        style={[styles.sheet, { backgroundColor: colors.card }]}
      >
        {/* The title scrolls too: with large text, pinned to the top it would take up the whole sheet. */}
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[
            styles.content,
            {
              paddingBottom: insets.bottom + SPACE.xl,
              paddingLeft: insets.left + SPACE.xl,
              paddingRight: insets.right + SPACE.xl,
            },
          ]}
        >
          <View style={styles.top}>
            <AppText variant="section" header style={styles.title}>
              {title}
            </AppText>
            <IconButton label={closeText} icon={X} onPress={onClose} />
          </View>
          {children}
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, justifyContent: 'flex-end', alignItems: 'center' },
  sheet: {
    flexShrink: 1,
    width: '100%',
    maxWidth: 560,
    borderTopLeftRadius: RADIUS.sheet,
    borderTopRightRadius: RADIUS.sheet,
    overflow: 'hidden',
  },
  content: { paddingTop: SPACE.m, gap: SPACE.l },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: SPACE.s },
  title: { flex: 1, paddingTop: SPACE.m },
})
