import type { ReactNode } from 'react'
import { ScrollView, StyleSheet } from 'react-native'

/**
 * What comes after the scrolling area, such as the notice with Undo. At the largest text size, a
 * notice is taller than the screen: here it takes at most a third of it and scrolls inside, so that
 * the content does not disappear between it and the header, and Undo does not end up behind the
 * tabs.
 */
export function Footer({ children }: { children: ReactNode }) {
  return (
    <ScrollView
      // On Android, the scroll bar that is always visible shows that there is more below.
      persistentScrollbar
      keyboardShouldPersistTaps="handled"
      style={styles.footer}
    >
      {children}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  footer: { flexGrow: 0, flexShrink: 0, maxHeight: '33%' },
})
