import { createContext, createElement, use, type ReactNode } from 'react'

import { hostComponent } from './host-component'

/** The ones of the window. */
export const insets = { top: 24, right: 0, bottom: 24, left: 0 }

export const SafeAreaInsetsContext = createContext(insets)
export const useSafeAreaInsets = () => use(SafeAreaInsetsContext)
/** The app only uses it inside a Modal, which takes the whole window. */
export const SafeAreaProvider = ({ children }: { children: ReactNode }) =>
  createElement(SafeAreaInsetsContext, { value: insets }, children)
export const SafeAreaView = hostComponent('SafeAreaView')
