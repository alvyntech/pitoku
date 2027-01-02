import type { ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'

import { SPACE, RADIUS } from './tokens'
import { useColors } from './useColors'

export function Card({ children }: { children: ReactNode }) {
  const colors = useColors()

  return <View style={[styles.card, { backgroundColor: colors.card }]}>{children}</View>
}

const styles = StyleSheet.create({
  card: { borderRadius: RADIUS.card, padding: SPACE.l, gap: SPACE.m },
})
