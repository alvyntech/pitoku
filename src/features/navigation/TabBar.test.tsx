import { beforeEach, describe, expect, it, vi } from 'vitest'

import { contrast } from '../../../tests/helpers/contrast'
import { backgroundOf } from '../../../tests/helpers/background'
import { Platform, fakeSystem } from '../../../tests/helpers/react-native'
import { insets } from '../../../tests/helpers/react-native-safe-area-context'
import { find, styleOf, render, textOf, press, findAll } from '../../../tests/helpers/render'
import { RegionProvider } from '@/features/region/RegionProvider'
import { TABS } from './tabs'
import { TabBar } from './TabBar'

const router = vi.hoisted(() => ({ navigate: vi.fn() }))
vi.mock('expo-router', () => ({ useRouter: () => router }))

const navigateToTab = vi.fn()
const emit = vi.fn()

beforeEach(() => {
  vi.clearAllMocks()
  emit.mockReturnValue({ defaultPrevented: false })
  fakeSystem.scheme = 'light'
  fakeSystem.fontScale = 1
  fakeSystem.width = 360
  Object.assign(insets, { left: 0, right: 0 })
  Platform.OS = 'android'
})

function open(index: number) {
  const routes = TABS.map(({ route }) => ({ key: `key-${route}`, name: route }))
  return render(
    <RegionProvider>
      <TabBar state={{ index, routes }} emitter={{ emit } as never} navigateToTab={navigateToTab} />
    </RegionProvider>,
  )
}

const NAMES = ['Hoje', 'Diário', 'Plano escolar', 'Reunião']

describe.each(NAMES.map((name, index) => ({ name, index })))('on $name', ({ name, index }) => {
  it('the screen reader hears the current tab, and only that one, as selected', async () => {
    const bar = await open(index)
    const tabs = findAll(bar, 'Pressable').filter((node) => node.props.accessibilityRole === 'tab')
    expect(tabs.map(textOf)).toEqual(NAMES)
    const selected = tabs.filter(
      (node) => (node.props.accessibilityState as { selected: boolean }).selected,
    )
    expect(selected.map(textOf)).toEqual([name])
  })

  it('the current tab has a line, and not only another color', async () => {
    const bar = await open(index)
    const withLine = findAll(bar, 'Pressable').filter((item) =>
      findAll(item, 'View').some((node) => {
        const { height, backgroundColor } = styleOf(node)
        return height === 3 && backgroundColor !== 'transparent'
      }),
    )
    expect(withLine.map(textOf)).toEqual([name])
  })
})

it('on iPhone, the label says the position, because the tab role is not announced', async () => {
  Platform.OS = 'ios'
  const tab = find(await open(1), 'Pressable', 'Diário, aba 2 de 4')
  expect(tab.props.accessibilityRole).toBe('button')
  expect(tab.props.accessibilityState).toEqual({ selected: true })
})

it('pressing another tab goes to it, and pressing the current one does not', async () => {
  const bar = await open(0)
  await press(bar, 'Pressable', 'Reunião')
  expect(navigateToTab).toHaveBeenCalledExactlyOnceWith('key-(meeting)')
  await press(bar, 'Pressable', 'Hoje')
  expect(navigateToTab).toHaveBeenCalledOnce()
  expect(emit).toHaveBeenCalledTimes(2)
})

it.each([0, 1, 2, 3])('the new entry opens from tab %i', async (index) => {
  await press(await open(index), 'Pressable', 'Registrar')
  expect(router.navigate).toHaveBeenCalledExactlyOnceWith('/new-entry')
})

it.each(['light', 'dark'] as const)('AA contrast in %s mode', async (scheme) => {
  fakeSystem.scheme = scheme
  const bar = await open(0)
  for (const pressed of [false, true]) {
    for (const text of findAll(bar, 'Text')) {
      const color = styleOf(text).color as string
      expect(contrast(color, backgroundOf(text, pressed)), textOf(text)).toBeGreaterThanOrEqual(4.5)
    }
    for (const icon of findAll(bar, 'Svg')) {
      const color = icon.props.stroke as string
      expect(contrast(color, backgroundOf(icon, pressed)), 'icon').toBeGreaterThanOrEqual(3)
    }
  }
})

describe('large text', () => {
  it('at the normal size, each item is a column with an icon', async () => {
    expect(findAll(await open(0), 'Svg')).toHaveLength(5)
  })

  it.each([1.3, 2, 3.1])('at %f times, the items can wrap into rows', async (fontScale) => {
    fakeSystem.fontScale = fontScale
    const bar = await open(0)
    expect(findAll(bar, 'Svg')).toHaveLength(0)
    const [tabs] = findAll(bar, 'View').filter((node) => node.props.accessibilityRole === 'tablist')
    expect(styleOf(tabs!)).toMatchObject({ flexWrap: 'wrap', maxWidth: '100%' })
    expect(styleOf(tabs!.parent!)).toMatchObject({ flexWrap: 'wrap' })
    // The tabs take the room there is, and the header has the button.
    expect(findAll(bar, 'Pressable').map(textOf)).toEqual(NAMES)
  })

  it('on a wide screen, the width of the bar counts, and not the width of the window', async () => {
    fakeSystem.width = 820
    expect(findAll(await open(0), 'Svg')).toHaveLength(5)
    fakeSystem.fontScale = 2.643
    expect(findAll(await open(0), 'Svg')).toHaveLength(0)
  })

  it('the side insets of the screen count', async () => {
    fakeSystem.width = 640
    fakeSystem.fontScale = 2
    expect(findAll(await open(0), 'Svg')).toHaveLength(5)
    Object.assign(insets, { left: 48, right: 48 })
    expect(findAll(await open(0), 'Svg')).toHaveLength(0)
  })

  it('every item has at least 48 on each side', async () => {
    for (const item of findAll(await open(0), 'Pressable')) {
      expect(styleOf(item).minHeight).toBeGreaterThanOrEqual(48)
      expect(styleOf(item).minWidth).toBeGreaterThanOrEqual(48)
    }
  })
})
