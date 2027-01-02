import { Platform } from 'react-native'

import { typography } from '@/design-system/tokens'
import { useReduceMotion } from '@/design-system/useReduceMotion'

/** What the stack of the whole app and the one of each tab have in common. */
export function useStackOptions() {
  const reduceMotion = useReduceMotion()

  return {
    // Until the screen gives its own. Without it, the name of the file would appear for an instant.
    title: '',
    // iPhone only. On Android, the title is always the small one.
    headerLargeTitleEnabled: true,
    headerBackButtonDisplayMode: 'minimal',
    headerTitleStyle: Platform.OS === 'android' ? typography().section : undefined,
    // The native stack does not check “reduce motion” on its own.
    animation: reduceMotion ? 'none' : undefined,
  } as const
}
