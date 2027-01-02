import { Stack } from 'expo-router'

import { useStackOptions } from './useStackOptions'

/** Each tab has its own, so that Settings and Help open inside it and the bar stays. */
export function TabStack() {
  return <Stack screenOptions={useStackOptions()} />
}
