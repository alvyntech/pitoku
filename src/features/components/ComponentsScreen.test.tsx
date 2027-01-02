import { beforeEach, describe, expect, it } from 'vitest'

import { contrast } from '../../../tests/helpers/contrast'
import { ancestors, isVeil, backgroundOf } from '../../../tests/helpers/background'
import { Platform, fakeSystem } from '../../../tests/helpers/react-native'
import { styleOf, render, textOf, press, findAll } from '../../../tests/helpers/render'
import { AppearanceProvider } from '@/features/appearance/AppearanceProvider'
import { ComponentsScreen } from './ComponentsScreen'

// The internal screen has every component and state, so the rules in
// docs/design/conventions/interface.md are checked here all at once. A new component is added to
// the screen and is covered from the start.

beforeEach(() => {
  fakeSystem.scheme = 'light'
  fakeSystem.fontScale = 1
  Platform.OS = 'ios'
})

const open = () =>
  render(
    <AppearanceProvider>
      <ComponentsScreen />
    </AppearanceProvider>,
  )

async function openAll() {
  const screen = await open()
  await press(screen, 'Pressable', 'Abrir folha')
  return screen
}

it('the screen shows all the components', async () => {
  Platform.OS = 'android'
  const screen = await openAll()
  expect(findAll(screen, 'TextInput')).toHaveLength(4)
  expect(findAll(screen, 'Modal')).toHaveLength(1)
  expect(findAll(screen, 'Switch').map(({ props }) => props.value)).toEqual([true, false])
  expect(findAll(screen, 'Pressable').length).toBeGreaterThan(15)
  const states = findAll(screen, 'Pressable').map(({ props }) => props.accessibilityState)
  expect(states).toContainEqual({ disabled: true, busy: false })
  expect(states).toContainEqual({ disabled: true, busy: true })
})

it('every touch target has at least 48 on each side', async () => {
  const screen = await openAll()
  const targets = findAll(screen, 'Pressable', 'TextInput').filter((target) => !isVeil(target))
  for (const target of targets) {
    const { minHeight, minWidth, height, width } = styleOf(target)
    const name = (target.props.accessibilityLabel as string | undefined) ?? textOf(target)
    expect(minHeight, name).toBeGreaterThanOrEqual(48)
    expect(minWidth, name).toBeGreaterThanOrEqual(48)
    expect([height, width], name).toEqual([undefined, undefined])
  }
})

describe.each(['light', 'dark'] as const)('%s mode', (scheme) => {
  it.each([false, true])('AA contrast, with the buttons pressed: %s', async (pressed) => {
    fakeSystem.scheme = scheme
    const screen = await openAll()

    for (const text of findAll(screen, 'Text')) {
      const color = styleOf(text).color as string
      expect(contrast(color, backgroundOf(text, pressed)), textOf(text)).toBeGreaterThanOrEqual(4.5)
    }
    for (const icon of findAll(screen, 'Svg')) {
      const color = icon.props.stroke as string
      expect(contrast(color, backgroundOf(icon, pressed)), 'icon').toBeGreaterThanOrEqual(3)
    }
    for (const toggle of findAll(screen, 'Switch')) {
      // Without a color, the system paints the thumb white.
      const {
        value,
        trackColor,
        thumbColor = '#ffffff',
      } = toggle.props as {
        value: boolean
        thumbColor?: string
        trackColor: Record<string, string>
      }
      const track = trackColor[String(value)]!
      expect(contrast(track, backgroundOf(toggle, pressed)), 'track').toBeGreaterThanOrEqual(3)
      expect(contrast(thumbColor, track), 'thumb').toBeGreaterThanOrEqual(3)
    }
    for (const field of findAll(screen, 'TextInput')) {
      const { color, backgroundColor, borderColor } = styleOf(field) as Record<string, string>
      const example = field.props.placeholderTextColor as string
      expect(contrast(color!, backgroundColor!)).toBeGreaterThanOrEqual(4.5)
      expect(contrast(example, backgroundColor!)).toBeGreaterThanOrEqual(4.5)
      expect(contrast(borderColor!, backgroundOf(field, pressed))).toBeGreaterThanOrEqual(3)
      expect(contrast(borderColor!, backgroundColor!)).toBeGreaterThanOrEqual(3)
    }
  })
})

describe('large text', () => {
  it('no text limits its size or cuts lines', async () => {
    const screen = await openAll()
    for (const text of findAll(screen, 'Text', 'TextInput')) {
      expect(text.props.allowFontScaling).not.toBe(false)
      expect(text.props.maxFontSizeMultiplier).toBeUndefined()
      expect(text.props.numberOfLines).toBeUndefined()
    }
  })

  it('nothing around a text has a fixed height', async () => {
    const screen = await openAll()
    for (const text of findAll(screen, 'Text', 'TextInput')) {
      for (const item of [text, ...ancestors(text)]) {
        const { height, maxHeight } = styleOf(item)
        expect([height, maxHeight], textOf(text)).toEqual([undefined, undefined])
      }
    }
  })

  // Without this, text on one line with an icon pushes the rest off the screen.
  it('every text beside another element can wrap', async () => {
    const screen = await openAll()
    for (const text of findAll(screen, 'Text')) {
      const parent = text.parent!
      if (styleOf(parent).flexDirection !== 'row') continue
      const { flex, flexShrink } = styleOf(text)
      expect(flex ?? flexShrink, textOf(text)).toBe(1)
    }
  })

  // With `alignSelf`, the element takes the size of the text and would go past the edge of the
  // screen.
  it('what adjusts to the text does not go past the available width', async () => {
    const screen = await openAll()
    const adjusted = findAll(screen, 'View').filter(
      (node) => styleOf(node).alignSelf === 'flex-start',
    )
    expect(adjusted).toHaveLength(3)
    for (const node of adjusted) expect(styleOf(node).maxWidth, textOf(node)).toBe('100%')
  })

  it('the icon grows with the text, up to double', async () => {
    const sizes = async (fontScale: number) => {
      fakeSystem.fontScale = fontScale
      return findAll(await open(), 'Svg').map(({ props }) => props.width)
    }
    const normal = (await sizes(1)) as number[]
    expect(await sizes(1.5)).toEqual(normal.map((side) => side * 1.5))
    expect(await sizes(3.1)).toEqual(normal.map((side) => side * 2))
  })
})
