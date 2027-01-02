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
import { useTexts } from '@/features/region/RegionProvider'
import { Footer } from './Footer'

/**
 * From here on, the menu scrolls with the screen: fixed at the top, it would leave little room
 * between it and the tabs.
 */
const LARGE_TEXT = 1.5

type Props = {
  title: string
  /** Comes after the scrolling area, such as the notice with Undo. */
  footer?: ReactNode
} & (
  | { children: ReactNode; list?: undefined }
  /** For a long list, which scrolls on its own. It receives the title to put at the start. */
  | { list: (title: ReactElement) => ReactNode; children?: undefined }
)

/** The frame of the four tabs: menu at the top, title and scrolling content. */
export function TabScreen({ title, children, list, footer }: Props) {
  const colors = useColors()
  const router = useRouter()
  const { navigation } = useTexts()
  const topScrolls = useWindowDimensions().fontScale >= LARGE_TEXT
  const [menuOpen, setMenuOpen] = useState(false)

  const open = (route: '/help' | '/settings') => {
    setMenuOpen(false)
    router.navigate(route)
  }

  const top = (
    <View style={styles.top}>
      <IconButton label={navigation.openMenu} icon={Menu} onPress={() => setMenuOpen(true)} />
      <AppText variant="section" style={styles.brand}>
        {navigation.brand}
      </AppText>
    </View>
  )
  const header = (
    <>
      {topScrolls && top}
      <AppText variant="title" header>
        {title}
      </AppText>
    </>
  )

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[styles.screen, { backgroundColor: colors.background }]}
    >
      {!topScrolls && top}
      {list ? (
        list(header)
      ) : (
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
          {header}
          {children}
        </ScrollView>
      )}
      {footer && <Footer>{footer}</Footer>}

      <Sheet
        visible={menuOpen}
        title={navigation.menu}
        closeText={navigation.closeMenu}
        onClose={() => setMenuOpen(false)}
      >
        <Button
          variant="secondary"
          icon={CircleQuestionMark}
          label={navigation.help}
          onPress={() => open('/help')}
        />
        <Button
          variant="secondary"
          icon={Settings}
          label={navigation.settings}
          onPress={() => open('/settings')}
        />
      </Sheet>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.xs,
    paddingHorizontal: SPACE.s,
    paddingVertical: SPACE.xs,
  },
  brand: {
    flexShrink: 1,
    fontFamily: TYPOGRAPHY.brand.fontFamily,
    fontWeight: TYPOGRAPHY.brand.fontWeight,
  },
  content: { padding: SPACE.l, gap: SPACE.l },
})
