import { Platform } from 'react-native'

import { typography } from '@/design-system/tokens'
import { useColors } from '@/design-system/useColors'
import { useReduceMotion } from '@/design-system/useReduceMotion'

/** Before it, the system has no glass to put behind the title while the screen scrolls. */
const FIRST_IOS_WITH_GLASS = 26

/** What the stack of the whole app and the one of each tab have in common. */
export function useStackOptions() {
  const colors = useColors()
  const reduceMotion = useReduceMotion()
  const withoutGlass =
    Platform.OS === 'ios' && parseInt(Platform.Version, 10) < FIRST_IOS_WITH_GLASS

  return {
    // Until the screen gives its own. Without it, the name of the file would appear for an instant.
    title: '',
    // iPhone only. On Android, the title is always the small one.
    headerLargeTitleEnabled: true,
    // With the large title, the library leaves the header transparent. From iOS 26 on, a color here
    // would hide the title.
    headerStyle: withoutGlass ? { backgroundColor: colors.background } : undefined,
    headerBackButtonDisplayMode: 'minimal',
    headerTitleStyle: Platform.OS === 'android' ? typography().section : undefined,
    // The native stack does not check “reduce motion” on its own.
    animation: reduceMotion ? 'none' : undefined,
  } as const
}
