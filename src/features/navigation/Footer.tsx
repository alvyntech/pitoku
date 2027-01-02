import type { ReactNode } from 'react'
import { Platform, ScrollView, StyleSheet } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

type Props = {
  children: ReactNode
  /** On a route outside `(tabs)`, `Screen` already leaves the bottom free. */
  overTabs: boolean
}

/**
 * What comes after the scrolling area, such as the notice with Undo. At the largest text size, a
 * notice is taller than the screen: here it takes at most a third of it and scrolls inside, so that
 * the content does not disappear between it and the header, and Undo does not end up behind the
 * tabs.
 */
export function Footer({ children, overTabs }: Props) {
  // On iPhone, each tab goes under the bar, and its inset has the height of it. iOS only keeps the
  // scrolling area clear. On Android, the tab ends above the bar.
  const { bottom } = useSafeAreaInsets()
  const underBar = Platform.OS === 'ios' && !overTabs

  return (
    <ScrollView
      // On Android, the scroll bar that is always visible shows that there is more below.
      persistentScrollbar
      keyboardShouldPersistTaps="handled"
      style={[styles.footer, underBar && { marginBottom: bottom }]}
    >
      {children}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  footer: { flexGrow: 0, flexShrink: 0, maxHeight: '33%' },
})
