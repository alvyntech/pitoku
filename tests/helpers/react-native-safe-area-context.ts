import { peca } from './host-component'

export const margens = { top: 24, right: 0, bottom: 24, left: 0 }

export const SafeAreaView = peca('SafeAreaView')
export const useSafeAreaInsets = () => margens
