import { useColorScheme } from 'react-native'

import { COLORS } from './tokens'

/** As cores do modo claro ou escuro, conforme o sistema. */
export function useColors() {
  return useColorScheme() === 'dark' ? COLORS.dark : COLORS.light
}
