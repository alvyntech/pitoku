import { StyleSheet, View } from 'react-native'

import { AppText } from '@/design-system/AppText'
import { SPACE } from '@/design-system/tokens'
import { useIosAnnouncement } from '@/design-system/useIosAnnouncement'
import { useColors } from '@/design-system/useColors'
import { useTexts } from '@/features/region/RegionProvider'

/** Replaces all the screens while the diary is being erased: none of them can read or save anything. */
export function ErasingScreen() {
  const colors = useColors()
  const { erase } = useTexts()
  useIosAnnouncement(erase.erasing)

  return (
    <View
      accessibilityLiveRegion="polite"
      style={[styles.screen, { backgroundColor: colors.background }]}
    >
      <AppText variant="section">{erase.erasing}</AppText>
    </View>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: SPACE.xl },
})
