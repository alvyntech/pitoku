import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createElement } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { COLORS } from '@/design-system/tokens'
import { TABS } from '@/features/navigation/tabs'
import { TabStack } from '@/features/navigation/TabStack'
import Layout, { unstable_settings as appSettings } from '../app/_layout'
import { unstable_settings as tabsSettings } from '../app/(tabs)/_layout'
import { unstable_settings as stackSettings } from '../app/(tabs)/(today,diary,plan,meeting)/_layout'
import { contrast } from './helpers/contrast'
import { Platform, fakeSystem } from './helpers/react-native'
import { render, findAll } from './helpers/render'

vi.mock('expo-crypto', () => ({ randomUUID: () => 'id-1' }))
// Already with a profile: without one, the app opens on onboarding.
const database = {
  getFirstAsync: async () => ({ id: 'p1', nickname: 'Léo', grade: 8, region: 'br' }),
}
vi.mock('@/data/database/database', () => ({
  openDatabase: async () => ({ type: 'open', database }),
}))
const erasePdfs = vi.hoisted(() => vi.fn())
vi.mock('@/features/meeting/pdf', () => ({ erasePdfs }))
vi.mock('expo-status-bar', () => ({ StatusBar: () => null }))
vi.mock('expo-system-ui', () => ({ setBackgroundColorAsync: async () => undefined }))
vi.mock('expo-router/js-tabs', () => ({ Tabs: () => null }))
vi.mock('expo-router', () => ({
  DefaultTheme: { colors: {} },
  Stack: Object.assign((props: object) => createElement('Stack', props), {
    Screen: (props: object) => createElement('Screen', props),
  }),
  ThemeProvider: (props: object) => createElement('ThemeProvider', props),
}))

beforeEach(() => {
  Object.assign(fakeSystem, { scheme: 'light', reduceMotion: false })
  Object.assign(Platform, { OS: 'ios', Version: '26.0' })
})

describe.each([
  ['the app', Layout],
  ['each tab', TabStack],
])('the stack of %s', (_name, TestedLayout) => {
  const options = async () =>
    findAll(await render(<TestedLayout />), 'Stack')[0]!.props.screenOptions as Record<
      string,
      unknown
    >

  it.each([
    [true, 'none'],
    [false, undefined],
  ])(
    'with “reduce motion” at %s, the animation between screens is %s',
    async (reduce, animation) => {
      fakeSystem.reduceMotion = reduce
      expect(await options()).toMatchObject({ animation })
    },
  )

  it('shows the header, with the title that shrinks', async () => {
    const { headerShown = true, headerLargeTitleEnabled } = await options()
    expect(headerShown).toBe(true)
    expect(headerLargeTitleEnabled).toBe(true)
  })

  it.each(['light', 'dark'] as const)(
    'on an iPhone without glass, the text does not pass behind the title, in %s mode',
    async (scheme) => {
      fakeSystem.scheme = scheme
      Platform.Version = '18.7.1'
      const { headerStyle } = await options()
      expect(headerStyle).toEqual({ backgroundColor: COLORS[scheme].background })
    },
  )

  // There, a color would hide the large title.
  it('from iOS 26 on, leaves the background to the system', async () => {
    expect((await options()).headerStyle).toBeUndefined()
  })
})

it('only the screens over the tabs have a header here, and the forms close instead of going back', async () => {
  const app = await render(<Layout />)
  const options = Object.fromEntries(
    findAll(app, 'Screen').map(({ props }) => [props.name, props.options]),
  )
  expect(options['(tabs)']).toMatchObject({ headerShown: false })
  for (const form of ['new-entry', 'entry/[id]/edit'])
    expect(options[form]).toMatchObject({ presentation: 'modal' })
})

it.each(['light', 'dark'] as const)('the header follows the %s mode', async (scheme) => {
  fakeSystem.scheme = scheme
  const { value } = findAll(await render(<Layout />), 'ThemeProvider')[0]!.props
  const { dark, colors } = value as { dark: boolean; colors: Record<string, string> }
  expect(dark).toBe(scheme === 'dark')
  expect(contrast(colors.text!, colors.card!)).toBeGreaterThanOrEqual(4.5)
  expect(contrast(colors.primary!, colors.card!)).toBeGreaterThanOrEqual(4.5)
  expect(colors.card).toBe(COLORS[scheme].background)
})

it('whoever arrives by a direct link finds a tab under it when going back', () => {
  const tabs = fileURLToPath(new URL('../app/(tabs)', import.meta.url))
  expect(appSettings.anchor).toBe('(tabs)')
  expect(tabsSettings.anchor).toBe(TABS[0].route)
  for (const { name, route } of TABS)
    expect(existsSync(`${tabs}/${route}/${stackSettings[name].anchor}.tsx`)).toBe(true)
})

it('on opening, clears the PDF left behind if the app closed right after sharing', async () => {
  erasePdfs.mockClear()
  await render(<Layout />)
  expect(erasePdfs).toHaveBeenCalledOnce()
})
