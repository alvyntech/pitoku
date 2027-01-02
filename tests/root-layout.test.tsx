import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createElement } from 'react'
import { expect, it, vi } from 'vitest'

import { COLORS } from '@/design-system/tokens'
import { TABS } from '@/features/navigation/tabs'
import Layout, { unstable_settings as appSettings } from '../app/_layout'
import { unstable_settings as tabsSettings } from '../app/(tabs)/_layout'
import { unstable_settings as stackSettings } from '../app/(tabs)/(today,diary,plan,meeting)/_layout'
import { contrast } from './helpers/contrast'
import { fakeSystem } from './helpers/react-native'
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

it.each([
  [true, 'none'],
  [false, undefined],
])('with “reduce motion” at %s, the animation between screens is %s', async (reduce, animation) => {
  fakeSystem.reduceMotion = reduce
  const app = await render(<Layout />)
  expect(findAll(app, 'Stack')[0]?.props.screenOptions).toMatchObject({ animation })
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
