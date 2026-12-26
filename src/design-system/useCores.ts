import { useColorScheme } from 'react-native'

import { CORES } from './tokens'

/** As cores do modo claro ou escuro, conforme o sistema. */
export function useCores() {
  return useColorScheme() === 'dark' ? CORES.escuro : CORES.claro
}
