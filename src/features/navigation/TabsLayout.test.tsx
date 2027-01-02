import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import type { TestInstance } from 'test-renderer'
import { beforeEach, describe, expect, it } from 'vitest'

import { contrast } from '../../../tests/helpers/contrast'
import { Platform, fakeSystem } from '../../../tests/helpers/react-native'
import { findAll, render, textOf } from '../../../tests/helpers/render'
import { COLORS } from '@/design-system/tokens'
import { RegionProvider } from '@/features/region/RegionProvider'
import { TabsLayout } from './TabsLayout'

beforeEach(() => {
  fakeSystem.scheme = 'light'
  Platform.OS = 'ios'
})

async function open() {
  const screen = await render(
    <RegionProvider>
      <TabsLayout />
    </RegionProvider>,
  )
  return findAll(screen, 'NativeTabs')[0]!
}
const childrenOf = (node: TestInstance) => node.children as TestInstance[]

it.each(['ios', 'android'] as const)(
  'the bar has the four tabs and no action, on %s',
  async (os) => {
    Platform.OS = os
    const tabs = childrenOf(await open())
    expect(tabs.map(({ type }) => type)).toEqual(['Tab', 'Tab', 'Tab', 'Tab'])
    // The system reads the visible name, and adds the position by itself.
    expect(tabs.map(textOf)).toEqual(['Hoje', 'Diário', 'Plano', 'Reunião'])
    for (const { props } of tabs) {
      expect(props.accessibilityLabel).toBeUndefined()
      expect(props.hidden).toBeUndefined()
    }
  },
)

it('each tab leads to a folder of routes', async () => {
  const routes = fileURLToPath(new URL('../../../app/(tabs)', import.meta.url))
  for (const tab of childrenOf(await open()))
    expect(existsSync(`${routes}/${tab.props.name as string}`), textOf(tab)).toBe(true)
})

it('each tab has its own icon on each system, and on iPhone another one when it is the current', async () => {
  const icons = findAll(await open(), 'TabIcon').map(
    ({ props }) => props as { sf: { default: string; selected: string }; md: string },
  )
  expect(new Set(icons.map(({ md }) => md)).size).toBe(4)
  // Before iOS 26, nothing else but the color shows the current tab.
  expect(new Set(icons.flatMap(({ sf }) => [sf.default, sf.selected])).size).toBe(8)
})

it('on Android, Back leads to Today before leaving', async () => {
  const bar = await open()
  expect(bar.props.backBehavior).toBe('initialRoute')
  expect(textOf(childrenOf(bar)[0]!)).toBe('Hoje')
})

// A color here would hide the glass, or the blur before iOS 26.
it('on iPhone, only the color of the current tab comes from the app, and it follows the glass', async () => {
  const { children: _, backBehavior, ...style } = (await open()).props
  expect(style).toEqual({
    tintColor: { dynamic: { light: COLORS.light.accent, dark: COLORS.dark.accent } },
  })
})

describe.each(['light', 'dark'] as const)('on Android, in %s mode', (scheme) => {
  beforeEach(() => {
    Platform.OS = 'android'
    fakeSystem.scheme = scheme
  })

  it('the names and the icons have contrast, also when pressed', async () => {
    const { backgroundColor, tintColor, indicatorColor, rippleColor, iconColor, labelStyle } = (
      await open()
    ).props as Record<string, string> & { labelStyle: { color: string } }
    for (const background of [backgroundColor!, rippleColor!]) {
      expect(contrast(tintColor!, background)).toBeGreaterThanOrEqual(4.5)
      expect(contrast(labelStyle.color, background)).toBeGreaterThanOrEqual(4.5)
      expect(contrast(iconColor!, background)).toBeGreaterThanOrEqual(3)
    }
    expect(contrast(tintColor!, indicatorColor!)).toBeGreaterThanOrEqual(3)
  })

  it('every name is always in view, and the current tab has more than another color', async () => {
    const { labelVisibilityMode, disableIndicator } = (await open()).props
    expect(labelVisibilityMode).toBe('labeled')
    expect(disableIndicator).toBeUndefined()
  })
})
