import type { LucideIcon } from 'lucide-react-native'
import { StyleSheet, View } from 'react-native'

import { Icon } from '@/design-system/Icon'
import { AppText } from '@/design-system/AppText'
import { SPACE } from '@/design-system/tokens'

export function Notice({ icon, text }: { icon: LucideIcon; text: string }) {
  return (
    <View style={styles.notice}>
      <Icon glyph={icon} color="accent" />
      <AppText style={styles.text}>{text}</AppText>
    </View>
  )
}

const styles = StyleSheet.create({
  notice: { flexDirection: 'row', gap: SPACE.m },
  text: { flex: 1 },
})
