import { useColorScheme } from 'react-native'

import { COLORS } from './tokens'

/** The colors of light or dark mode, following the system. */
export function useColors() {
  return useColorScheme() === 'dark' ? COLORS.dark : COLORS.light
}
