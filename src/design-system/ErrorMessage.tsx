import CircleAlert from 'lucide-react-native/icons/circle-alert'
import { StyleSheet, View } from 'react-native'

import { Icon } from './Icon'
import { AppText } from './AppText'
import { SPACE } from './tokens'
import { useIosAnnouncement } from './useIosAnnouncement'

/** An error in words, with an icon. Both screen readers read it when it appears or changes. */
export function ErrorMessage({ text }: { text: string }) {
  useIosAnnouncement(text)

  return (
    <View accessibilityLiveRegion="polite" style={styles.error}>
      <Icon glyph={CircleAlert} color="danger" size={18} />
      <AppText variant="caption" color="danger" style={styles.text}>
        {text}
      </AppText>
    </View>
  )
}

const styles = StyleSheet.create({
  error: { flexDirection: 'row', gap: SPACE.s },
  text: { flex: 1 },
})
