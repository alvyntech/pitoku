import { beforeEach, describe, expect, it, vi } from 'vitest'

import { contraste } from '../../../tests/helpers/contrast'
import { fundoDe } from '../../../tests/helpers/background'
import { Platform, sistema } from '../../../tests/helpers/react-native'
import { margens } from '../../../tests/helpers/react-native-safe-area-context'
import { achar, estiloDe, renderizar, textoDe, tocar, todos } from '../../../tests/helpers/render'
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
  sistema.modo = 'light'
  sistema.fontScale = 1
  sistema.largura = 360
  Object.assign(margens, { left: 0, right: 0 })
  Platform.OS = 'android'
})

function open(index: number) {
  const routes = TABS.map(({ route }) => ({ key: `key-${route}`, name: route }))
  return renderizar(
    <RegionProvider>
      <TabBar state={{ index, routes }} emitter={{ emit } as never} navigateToTab={navigateToTab} />
    </RegionProvider>,
  )
}

const NAMES = ['Hoje', 'Diário', 'Plano escolar', 'Reunião']

describe.each(NAMES.map((name, index) => ({ name, index })))('on $name', ({ name, index }) => {
  it('the screen reader hears the current tab, and only that one, as selected', async () => {
    const bar = await open(index)
    const tabs = todos(bar, 'Pressable').filter((node) => node.props.accessibilityRole === 'tab')
    expect(tabs.map(textoDe)).toEqual(NAMES)
    const selected = tabs.filter(
      (node) => (node.props.accessibilityState as { selected: boolean }).selected,
    )
    expect(selected.map(textoDe)).toEqual([name])
  })

  it('the current tab has a line, and not only another color', async () => {
    const bar = await open(index)
    const withLine = todos(bar, 'Pressable').filter((item) =>
      todos(item, 'View').some((node) => {
        const { height, backgroundColor } = estiloDe(node)
        return height === 3 && backgroundColor !== 'transparent'
      }),
    )
    expect(withLine.map(textoDe)).toEqual([name])
  })
})

it('on iPhone, the label says the position, because the tab role is not announced', async () => {
  Platform.OS = 'ios'
  const tab = achar(await open(1), 'Pressable', 'Diário, aba 2 de 4')
  expect(tab.props.accessibilityRole).toBe('button')
  expect(tab.props.accessibilityState).toEqual({ selected: true })
})

it('pressing another tab goes to it, and pressing the current one does not', async () => {
  const bar = await open(0)
  await tocar(bar, 'Pressable', 'Reunião')
  expect(navigateToTab).toHaveBeenCalledExactlyOnceWith('key-meeting')
  await tocar(bar, 'Pressable', 'Hoje')
  expect(navigateToTab).toHaveBeenCalledOnce()
  expect(emit).toHaveBeenCalledTimes(2)
})

it.each([0, 1, 2, 3])('the new entry opens from tab %i', async (index) => {
  await tocar(await open(index), 'Pressable', 'Registrar')
  expect(router.navigate).toHaveBeenCalledExactlyOnceWith('/new-entry')
})

it.each(['light', 'dark'] as const)('AA contrast in %s mode', async (scheme) => {
  sistema.modo = scheme
  const bar = await open(0)
  for (const pressed of [false, true]) {
    for (const text of todos(bar, 'Text')) {
      const color = estiloDe(text).color as string
      expect(contraste(color, fundoDe(text, pressed)), textoDe(text)).toBeGreaterThanOrEqual(4.5)
    }
    for (const icon of todos(bar, 'Svg')) {
      const color = icon.props.stroke as string
      expect(contraste(color, fundoDe(icon, pressed)), 'ícone').toBeGreaterThanOrEqual(3)
    }
  }
})

describe('large text', () => {
  it('at the normal size, each item is a column with an icon', async () => {
    expect(todos(await open(0), 'Svg')).toHaveLength(5)
  })

  it.each([1.3, 2, 3.1])('at %f times, the items can wrap into rows', async (fontScale) => {
    sistema.fontScale = fontScale
    const bar = await open(0)
    expect(todos(bar, 'Svg')).toHaveLength(0)
    const [tabs] = todos(bar, 'View').filter((node) => node.props.accessibilityRole === 'tablist')
    expect(estiloDe(tabs!)).toMatchObject({ flexWrap: 'wrap', maxWidth: '100%' })
    expect(estiloDe(tabs!.parent!)).toMatchObject({ flexWrap: 'wrap' })
  })

  it('on a wide screen, the width of the bar counts, and not the width of the window', async () => {
    sistema.largura = 820
    expect(todos(await open(0), 'Svg')).toHaveLength(5)
    sistema.fontScale = 2.643
    expect(todos(await open(0), 'Svg')).toHaveLength(0)
  })

  it('the side insets of the screen count', async () => {
    sistema.largura = 640
    sistema.fontScale = 2
    expect(todos(await open(0), 'Svg')).toHaveLength(5)
    Object.assign(margens, { left: 48, right: 48 })
    expect(todos(await open(0), 'Svg')).toHaveLength(0)
  })

  it('every item has at least 48 on each side', async () => {
    for (const item of todos(await open(0), 'Pressable')) {
      expect(estiloDe(item).minHeight).toBeGreaterThanOrEqual(48)
      expect(estiloDe(item).minWidth).toBeGreaterThanOrEqual(48)
    }
  })
})
