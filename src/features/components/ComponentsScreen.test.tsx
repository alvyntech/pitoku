import { beforeEach, describe, expect, it } from 'vitest'

import { contraste } from '../../../tests/helpers/contrast'
import { ancestrais, ehVeu, fundoDe } from '../../../tests/helpers/background'
import { Platform, sistema } from '../../../tests/helpers/react-native'
import { estiloDe, renderizar, textoDe, tocar, todos } from '../../../tests/helpers/render'
import { AppearanceProvider } from '@/features/appearance/AppearanceProvider'
import { ComponentsScreen } from './ComponentsScreen'

// A tela interna tem todos os componentes e estados, então as regras de docs/design/conventions/interface.md
// são conferidas aqui de uma vez. Componente novo entra na tela e já nasce coberto.

beforeEach(() => {
  sistema.modo = 'light'
  sistema.fontScale = 1
  Platform.OS = 'ios'
})

const open = () =>
  renderizar(
    <AppearanceProvider>
      <ComponentsScreen />
    </AppearanceProvider>,
  )

async function openAll() {
  const screen = await open()
  await tocar(screen, 'Pressable', 'Abrir folha')
  return screen
}

it('the screen shows all the components', async () => {
  Platform.OS = 'android'
  const screen = await openAll()
  expect(todos(screen, 'TextInput')).toHaveLength(4)
  expect(todos(screen, 'Modal')).toHaveLength(1)
  expect(todos(screen, 'Pressable').length).toBeGreaterThan(15)
  const states = todos(screen, 'Pressable').map(({ props }) => props.accessibilityState)
  expect(states).toContainEqual({ disabled: true, busy: false })
  expect(states).toContainEqual({ disabled: true, busy: true })
})

it('every touch target has at least 48 on each side', async () => {
  const screen = await openAll()
  const targets = todos(screen, 'Pressable', 'TextInput').filter((target) => !ehVeu(target))
  for (const target of targets) {
    const { minHeight, minWidth, height, width } = estiloDe(target)
    const name = (target.props.accessibilityLabel as string | undefined) ?? textoDe(target)
    expect(minHeight, name).toBeGreaterThanOrEqual(48)
    expect(minWidth, name).toBeGreaterThanOrEqual(48)
    expect([height, width], name).toEqual([undefined, undefined])
  }
})

describe.each(['light', 'dark'] as const)('%s mode', (scheme) => {
  it.each([false, true])('AA contrast, with the buttons pressed: %s', async (pressed) => {
    sistema.modo = scheme
    const screen = await openAll()

    for (const text of todos(screen, 'Text')) {
      const color = estiloDe(text).color as string
      expect(contraste(color, fundoDe(text, pressed)), textoDe(text)).toBeGreaterThanOrEqual(4.5)
    }
    for (const icon of todos(screen, 'Svg')) {
      const color = icon.props.stroke as string
      expect(contraste(color, fundoDe(icon, pressed)), 'ícone').toBeGreaterThanOrEqual(3)
    }
    for (const field of todos(screen, 'TextInput')) {
      const { color, backgroundColor, borderColor } = estiloDe(field) as Record<string, string>
      const example = field.props.placeholderTextColor as string
      expect(contraste(color!, backgroundColor!)).toBeGreaterThanOrEqual(4.5)
      expect(contraste(example, backgroundColor!)).toBeGreaterThanOrEqual(4.5)
      expect(contraste(borderColor!, fundoDe(field, pressed))).toBeGreaterThanOrEqual(3)
      expect(contraste(borderColor!, backgroundColor!)).toBeGreaterThanOrEqual(3)
    }
  })
})

describe('large text', () => {
  it('no text limits its size or cuts lines', async () => {
    const screen = await openAll()
    for (const text of todos(screen, 'Text', 'TextInput')) {
      expect(text.props.allowFontScaling).not.toBe(false)
      expect(text.props.maxFontSizeMultiplier).toBeUndefined()
      expect(text.props.numberOfLines).toBeUndefined()
    }
  })

  it('nothing around a text has a fixed height', async () => {
    const screen = await openAll()
    for (const text of todos(screen, 'Text', 'TextInput')) {
      for (const item of [text, ...ancestrais(text)]) {
        const { height, maxHeight } = estiloDe(item)
        expect([height, maxHeight], textoDe(text)).toEqual([undefined, undefined])
      }
    }
  })

  // Sem isto, o texto em uma linha com ícone empurra o resto para fora da tela.
  it('every text beside another element can wrap', async () => {
    const screen = await openAll()
    for (const text of todos(screen, 'Text')) {
      const parent = text.parent!
      if (estiloDe(parent).flexDirection !== 'row') continue
      const { flex, flexShrink } = estiloDe(text)
      expect(flex ?? flexShrink, textoDe(text)).toBe(1)
    }
  })

  // Com `alignSelf`, o elemento fica do tamanho do texto e passaria da borda da tela.
  it('what adjusts to the text does not go past the available width', async () => {
    const screen = await openAll()
    const adjusted = todos(screen, 'View').filter(
      (node) => estiloDe(node).alignSelf === 'flex-start',
    )
    expect(adjusted).toHaveLength(3)
    for (const node of adjusted) expect(estiloDe(node).maxWidth, textoDe(node)).toBe('100%')
  })

  it('the icon grows with the text, up to double', async () => {
    const sizes = async (fontScale: number) => {
      sistema.fontScale = fontScale
      return todos(await open(), 'Svg').map(({ props }) => props.width)
    }
    const normal = (await sizes(1)) as number[]
    expect(await sizes(1.5)).toEqual(normal.map((side) => side * 1.5))
    expect(await sizes(3.1)).toEqual(normal.map((side) => side * 2))
  })
})
