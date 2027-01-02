// Replaces React Native in the component tests (see vitest.config.mts). Each part becomes an element with
// the same name and props, enough to check styles, roles and presses without a simulator.
// Does not measure layout: measure.ts gives an estimate, and the device has the final word.
import { createElement, Fragment, useSyncExternalStore, type ReactNode } from 'react'

import { hostComponent, type Props } from './host-component'

export const View = hostComponent('View')
export const Text = hostComponent('Text')
export const TextInput = hostComponent('TextInput')
export const Pressable = hostComponent('Pressable')
export const Image = hostComponent('Image')
export const Switch = hostComponent('Switch')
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
/** Mounts every item. The real one only mounts those close to the screen. */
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
  /** The mode the app set over the one the device uses. */
  forcedScheme: 'auto' as 'auto' | 'light' | 'dark',
  fontScale: 1,
  reduceMotion: false,
  announcements: [] as string[],
  /** The label of each field that code moved the focus to. */
  focuses: [] as string[],
  /** The offset of each scroll requested by code. */
  scrolls: [] as number[],
  width: 360,
  alerts: [] as AlertCall[],
  openedLinks: [] as string[],
  /** As on a device without a browser. */
  noBrowser: false,
}

export const Platform = { OS: 'ios' as 'ios' | 'android', Version: '26.0' }
type Dynamic = { light: string; dark: string }
/** As on a device, where it only exists on iPhone. */
export const DynamicColorIOS = (colors: Dynamic) => {
  if (Platform.OS !== 'ios') throw new Error('DynamicColorIOS is not available on this platform.')
  return { dynamic: colors }
}
const schemeListeners = new Set<() => void>()
export const Appearance = {
  setColorScheme: (scheme: typeof fakeSystem.forcedScheme) => {
    fakeSystem.forcedScheme = scheme
    schemeListeners.forEach((listener) => listener())
  },
}
/** As when the device changes mode with the app open. */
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
/** As when the person leaves the app, or comes back to it. */
export const changeAppState = (state: 'active' | 'background') =>
  appListeners.forEach((listener) => listener(state))
export const Keyboard = { dismiss: () => {} }
type MotionListener = (reduce: boolean) => void
const motionListeners = new Set<MotionListener>()
/** As when the person turns on “reduce motion” on the device with the app open. */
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
