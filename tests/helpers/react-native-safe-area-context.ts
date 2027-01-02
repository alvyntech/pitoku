import { hostComponent } from './host-component'

export const insets = { top: 24, right: 0, bottom: 24, left: 0 }

export const SafeAreaView = hostComponent('SafeAreaView')
export const useSafeAreaInsets = () => insets
