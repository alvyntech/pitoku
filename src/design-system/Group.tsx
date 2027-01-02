import type { ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'

import { RADIUS } from './tokens'
import { useColors } from './useColors'

/** Joins `Row`s that go together, with a line between one and the next. */
export function Group({ children }: { children: ReactNode }) {
  const colors = useColors()

  return (
    <View style={[styles.group, { backgroundColor: colors.card }]}>
      <View style={styles.rows}>{children}</View>
    </View>
  )
}

const styles = StyleSheet.create({
  group: { borderRadius: RADIUS.card, overflow: 'hidden' },
  // Each row draws the line above itself. This hides the first one, whichever row it is.
  rows: { marginTop: -1 },
})
