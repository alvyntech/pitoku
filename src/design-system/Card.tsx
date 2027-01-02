import type { ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'

import { SPACE, RADIUS } from './tokens'
import { useColors } from './useColors'

export function Card({ children }: { children: ReactNode }) {
  const colors = useColors()

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.separator }]}>
      {children}
    </View>
  )
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: RADIUS.card, padding: SPACE.l, gap: SPACE.m },
})
