import { StyleSheet, View } from 'react-native'

import { AppText } from '@/design-system/AppText'
import { SPACE } from '@/design-system/tokens'
import { useIosAnnouncement } from '@/design-system/useIosAnnouncement'
import { useColors } from '@/design-system/useColors'
import { useTexts } from '@/features/region/RegionProvider'

/** Fica no lugar de todas as telas enquanto o diário sai: nenhuma pode ler ou guardar nada. */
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
