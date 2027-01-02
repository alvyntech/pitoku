// Troca o React Native nos testes de componentes (veja vitest.config.mts). Cada peça vira um elemento
// com o mesmo nome e as mesmas props, o bastante para conferir estilos, papéis e toques sem simulador.
// Não mede layout: para uma estimativa há o medir.ts, e a palavra final é do aparelho.
import { createElement, Fragment, useSyncExternalStore, type ReactNode } from 'react'

import { hostComponent, type Props } from './host-component'

export const View = hostComponent('View')
export const Text = hostComponent('Text')
export const TextInput = hostComponent('TextInput')
export const Pressable = hostComponent('Pressable')
export const Image = hostComponent('Image')
export const KeyboardAvoidingView = hostComponent('KeyboardAvoidingView')
export const ScrollView = ({ contentContainerStyle, children, ...props }: Props) =>
  createElement(
    'ScrollView',
    props,
    createElement('View', { style: contentContainerStyle }, children),
  )
export const Modal = ({ visible, ...props }: Props) =>
  visible ? createElement('Modal', props) : null

type ListProps = Props & {
  sections: { data: unknown[] }[]
  keyExtractor: (item: unknown) => string
  renderItem: (item: { item: unknown }) => ReactNode
  renderSectionHeader: (section: { section: unknown }) => ReactNode
  ListHeaderComponent: ReactNode
}
/** Monta todos os itens. A de verdade só monta os que estão perto da tela. */
export const SectionList = ({
  sections,
  keyExtractor,
  renderItem,
  renderSectionHeader,
  ListHeaderComponent,
  contentContainerStyle,
  ...props
}: ListProps) =>
  createElement(
    'SectionList',
    props,
    createElement(
      'View',
      { style: contentContainerStyle },
      ListHeaderComponent,
      sections.map((section, i) =>
        createElement(
          Fragment,
          { key: i },
          renderSectionHeader({ section }),
          section.data.map((item) =>
            createElement(Fragment, { key: keyExtractor(item) }, renderItem({ item })),
          ),
        ),
      ),
    ),
  )

export const StyleSheet = {
  create: <T,>(styles: T) => styles,
  absoluteFill: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
}

type AlertButton = { text: string; style?: string; onPress?: () => void }
type AlertCall = { title: string; message?: string; buttons: AlertButton[] }

export const fakeSystem = {
  scheme: 'light' as 'light' | 'dark',
  /** O modo que o app fixou por cima do que o aparelho usa. */
  forcedScheme: 'auto' as 'auto' | 'light' | 'dark',
  fontScale: 1,
  reduceMotion: false,
  announcements: [] as string[],
  /** O rótulo de cada campo que recebeu foco pelo código. */
  focuses: [] as string[],
  /** A altura de cada rolagem pedida pelo código. */
  scrolls: [] as number[],
  width: 360,
  alerts: [] as AlertCall[],
  openedLinks: [] as string[],
  /** Como em um aparelho sem navegador. */
  noBrowser: false,
}

export const Platform = { OS: 'ios' as 'ios' | 'android' }
const schemeListeners = new Set<() => void>()
export const Appearance = {
  setColorScheme: (scheme: typeof fakeSystem.forcedScheme) => {
    fakeSystem.forcedScheme = scheme
    schemeListeners.forEach((listener) => listener())
  },
}
/** Como quando o aparelho muda de modo com o app aberto. */
export const changeDeviceScheme = (scheme: typeof fakeSystem.scheme) => {
  fakeSystem.scheme = scheme
  schemeListeners.forEach((listener) => listener())
}
export const useColorScheme = () =>
  useSyncExternalStore(
    (listener) => {
      schemeListeners.add(listener)
      return () => schemeListeners.delete(listener)
    },
    () => (fakeSystem.forcedScheme === 'auto' ? fakeSystem.scheme : fakeSystem.forcedScheme),
  )
export const useWindowDimensions = () => ({
  width: fakeSystem.width,
  fontScale: fakeSystem.fontScale,
})
export const Alert = {
  alert: (title: string, message?: string, buttons: AlertButton[] = []) =>
    void fakeSystem.alerts.push({ title, message, buttons }),
}
export const Linking = {
  openURL: async (url: string) => {
    if (fakeSystem.noBrowser) throw new Error('No app opens this address')
    fakeSystem.openedLinks.push(url)
  },
}
type AppListener = (state: string) => void
const appListeners = new Set<AppListener>()
export const AppState = {
  addEventListener: (_: 'change', listener: AppListener) => {
    appListeners.add(listener)
    return { remove: () => void appListeners.delete(listener) }
  },
}
/** Como quando a pessoa sai do app, ou volta para ele. */
export const changeAppState = (state: 'active' | 'background') =>
  appListeners.forEach((listener) => listener(state))
export const Keyboard = { dismiss: () => {} }
type MotionListener = (reduce: boolean) => void
const motionListeners = new Set<MotionListener>()
/** Como quando a pessoa liga “reduzir movimento” no aparelho com o app aberto. */
export const changeDeviceMotion = (reduce: boolean) => {
  fakeSystem.reduceMotion = reduce
  motionListeners.forEach((listener) => listener(reduce))
}
export const AccessibilityInfo = {
  isReduceMotionEnabled: async () => fakeSystem.reduceMotion,
  addEventListener: (_: 'reduceMotionChanged', listener: MotionListener) => {
    motionListeners.add(listener)
    return { remove: () => void motionListeners.delete(listener) }
  },
  announceForAccessibilityWithOptions: (text: string) => fakeSystem.announcements.push(text),
}
