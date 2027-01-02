import Plus from 'lucide-react-native/icons/plus'
import { beforeEach, expect, it, vi } from 'vitest'

import { contrast } from '../../../tests/helpers/contrast'
import { Platform, fakeSystem } from '../../../tests/helpers/react-native'
import { find, findAll, press, render, styleOf } from '../../../tests/helpers/render'
import { COLORS } from '@/design-system/tokens'
import { HeaderButtons, type HeaderButton } from './HeaderButtons'

vi.mock('expo-router', async () => ({
  Stack: (await import('../../../tests/helpers/expo-router-stack')).stackParts,
}))

beforeEach(() => {
  fakeSystem.scheme = 'light'
  Platform.OS = 'ios'
})

const open = (button?: Partial<HeaderButton>) =>
  render(
    <HeaderButtons
      side="right"
      buttons={[{ label: 'Registrar', symbol: 'plus', icon: Plus, onPress: vi.fn(), ...button }]}
    />,
  )

it.each(['ios', 'android'] as const)(
  'says its name, has a large enough target and acts when pressed, on %s',
  async (os) => {
    Platform.OS = os
    const onPress = vi.fn()
    const header = await open({ onPress })
    const button = find(header, 'Pressable', 'Registrar')
    expect(button.props.accessibilityRole).toBe('button')
    expect(styleOf(button).minHeight).toBeGreaterThanOrEqual(48)
    await press(header, 'Pressable', 'Registrar')
    expect(onPress).toHaveBeenCalledOnce()
  },
)

// On iOS 26 this color goes behind the white icon. Before it, it is the color of the icon.
it.each(['light', 'dark'] as const)(
  'on iPhone, the prominent one can be seen both ways, in %s mode',
  async (scheme) => {
    fakeSystem.scheme = scheme
    const { variant, tintColor } = find(
      await open({ look: 'prominent' }),
      'Pressable',
      'Registrar',
    ).props
    expect(variant).toBe('prominent')
    expect(contrast('#ffffff', tintColor as string)).toBeGreaterThanOrEqual(3)
    expect(contrast(tintColor as string, COLORS[scheme].background)).toBeGreaterThanOrEqual(3)
  },
)

it.each(['light', 'dark'] as const)(
  'on Android, each look has contrast, in %s mode',
  async (scheme) => {
    Platform.OS = 'android'
    fakeSystem.scheme = scheme
    for (const look of [undefined, 'on', 'prominent'] as const) {
      const header = await open({ look })
      const button = find(header, 'Pressable', 'Registrar')
      const icon = findAll(button, 'Svg')[0]!.props.stroke as string
      for (const pressed of [false, true]) {
        const background = styleOf(button, pressed).backgroundColor ?? COLORS[scheme].background
        expect(contrast(icon, background as string), look).toBeGreaterThanOrEqual(3)
      }
    }
  },
)
