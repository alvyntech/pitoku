import Trash2 from 'lucide-react-native/icons/trash-2'
import { act, useState, type ReactElement } from 'react'
import type { TestInstance } from 'test-renderer'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { InTab } from '../../tests/helpers/in-tab'
import { measure } from '../../tests/helpers/measure'
import { Platform, fakeSystem } from '../../tests/helpers/react-native'
import {
  find,
  isChecked,
  styleOf,
  nameOf,
  render,
  textOf,
  press,
  findAll,
} from '../../tests/helpers/render'
import { AppText } from './AppText'
import { UndoNotice } from './UndoNotice'
import { Button } from './Button'
import { Card } from './Card'
import { Group } from './Group'
import { Row } from './Row'
import { TextField } from './TextField'
import { Sheet } from './Sheet'
import { OptionList } from './OptionList'
import { COLORS, MIN_TOUCH_SIZE } from './tokens'

beforeEach(() => {
  fakeSystem.scheme = 'light'
  fakeSystem.fontScale = 1
  fakeSystem.reduceMotion = false
  fakeSystem.announcements = []
  Platform.OS = 'ios'
})

it.each([
  ['ios', { fontFamily: undefined, fontSize: 17 }],
  ['android', { fontFamily: 'Inter', fontSize: 16 }],
] as const)('on %s, the text uses the font of that system', async (platform, expected) => {
  Platform.OS = platform
  const screen = await render(
    <>
      <AppText>Foi um dia bom.</AppText>
      <TextField label="Nota" value="" onChange={() => {}} />
    </>,
  )
  for (const node of [findAll(screen, 'Text')[0]!, findAll(screen, 'TextInput')[0]!]) {
    const { fontFamily, fontSize } = styleOf(node)
    expect({ fontFamily, fontSize }).toEqual(expected)
  }
})

it('the card stands out by its background, without a border', async () => {
  const card = findAll(await render(<Card>{null}</Card>), 'View')[0]!
  expect(styleOf(card)).toMatchObject({ backgroundColor: COLORS.light.card, borderRadius: 24 })
  expect(styleOf(card).borderWidth).toBeUndefined()
})

describe('Row', () => {
  it('opens something, and is read with the name and the value', async () => {
    const onPress = vi.fn()
    const screen = await render(
      <Row name="Modo" value="Como no aparelho" hint="Abre as opções" onPress={onPress} />,
    )
    const row = find(screen, 'Pressable', 'Modo, Como no aparelho')
    expect(row.props.accessibilityRole).toBe('button')
    expect(row.props.accessibilityHint).toBe('Abre as opções')
    expect(findAll(screen, 'Svg')).toHaveLength(1)
    await press(screen, 'Pressable', 'Modo, Como no aparelho')
    expect(onPress).toHaveBeenCalledOnce()
  })

  it('only informs, read at once and without the arrow', async () => {
    const screen = await render(<Row name="Meio da conversa" value="Agenda" />)
    expect(findAll(screen, 'Pressable', 'Svg')).toEqual([])
    const row = find(screen, 'View', 'Meio da conversa, Agenda')
    expect(row.props.accessible).toBe(true)
  })

  it.each([true, false])(
    'changes from anywhere in the row and says if it is on: %s',
    async (checked) => {
      const onChange = vi.fn()
      const screen = await render(
        <Row name="Aguardando resposta" checked={checked} onChange={onChange} />,
      )
      const row = find(screen, 'Pressable', 'Aguardando resposta')
      expect(row.props.accessibilityRole).toBe('switch')
      expect(row.props.accessibilityState).toEqual({ checked })
      await press(screen, 'Pressable', 'Aguardando resposta')
      expect(onChange).toHaveBeenLastCalledWith(!checked)

      // What a physical keyboard reaches on Android.
      const toggle = findAll(screen, 'Switch')[0]!
      expect(toggle.props.value).toBe(checked)
      await act(async () => (toggle.props.onValueChange as (on: boolean) => void)(!checked))
      expect(onChange).toHaveBeenCalledTimes(2)
      expect(onChange).toHaveBeenLastCalledWith(!checked)
    },
  )

  it.each([
    ['ios', undefined],
    ['android', COLORS.light.textOnAction],
  ] as const)('on %s, the switch has the colors that were measured', async (os, thumb) => {
    Platform.OS = os
    const screen = await render(<Row name="Aguardando resposta" checked onChange={() => {}} />)
    const { toggle, outline } = COLORS.light
    expect(findAll(screen, 'Switch')[0]!.props).toMatchObject({
      trackColor: { true: toggle, false: outline },
      ios_backgroundColor: outline,
      thumbColor: thumb,
    })
  })

  it('paints in red what erases', async () => {
    const screen = await render(<Row danger icon={Trash2} name="Apagar tudo" onPress={() => {}} />)
    expect(styleOf(find(screen, 'Text', 'Apagar tudo')).color).toBe(COLORS.light.danger)
    expect(findAll(screen, 'Svg')[0]!.props.stroke).toBe(COLORS.light.danger)
  })

  it('the group hides the line above the first row, which keeps the touch size', async () => {
    const screen = await render(
      <Group>
        <Row name="Modo" onPress={() => {}} />
        <Row name="Movimento" onPress={() => {}} />
      </Group>,
    )
    const group = screen.children[0] as typeof screen
    const box = measure(group, { width: 390, height: 900 })
    const [first, second] = findAll(screen, 'Pressable').map(box)
    const { top } = box(group)
    expect(first!.top).toBe(top - 1)
    expect(first!.bottom - top).toBeGreaterThanOrEqual(MIN_TOUCH_SIZE)
    expect(second!.top).toBe(first!.bottom)
  })

  it('leaves the switch out of the touch and of the screen reader, so that it is not read twice', async () => {
    const screen = await render(<Row name="Aguardando resposta" checked onChange={() => {}} />)
    expect(findAll(screen, 'Switch')[0]!.parent!.props).toMatchObject({
      pointerEvents: 'none',
      importantForAccessibility: 'no-hide-descendants',
    })
  })

  it('lets the screen reader reach the control on the right side', async () => {
    const screen = await render(
      <Row name="Apoio">
        <Button variant="text" label="Escolher" onPress={() => {}} />
      </Row>,
    )
    expect(findAll(screen, 'View').filter(({ props }) => props.accessible)).toEqual([])
    expect(() => find(screen, 'Pressable', 'Escolher')).not.toThrow()
  })

  it('with large text, what is beside the name goes under it, and nothing is cut', async () => {
    const boxes = async (fontScale: number) => {
      fakeSystem.fontScale = fontScale
      const screen = await render(
        <Group>
          <Row name="Modo" value="Sempre claro" onPress={() => {}} />
          <Row name="Aguardando" checked onChange={() => {}} />
        </Group>,
      )
      const box = measure(screen.children[0] as typeof screen, {
        width: 320,
        height: 900,
        fontScale,
      })
      const [mode, chosen, waiting] = findAll(screen, 'Text').map(box)
      const rows = findAll(screen, 'Pressable').map(box)
      const toggle = box(findAll(screen, 'Switch')[0]!)
      for (const { right } of [mode!, chosen!, waiting!, toggle])
        expect(right).toBeLessThanOrEqual(320)
      expect(chosen!.bottom).toBeLessThanOrEqual(rows[0]!.bottom)
      expect(toggle.bottom).toBeLessThanOrEqual(rows[1]!.bottom)
      return { mode: mode!, chosen: chosen!, waiting: waiting!, toggle }
    }

    const normal = await boxes(1)
    expect(normal.chosen.left).toBeGreaterThanOrEqual(normal.mode.right)
    expect(normal.toggle.left).toBeGreaterThanOrEqual(normal.waiting.right)
    // Yoga rounds each box to a whole point.
    const large = await boxes(3.571)
    expect(large.chosen.top).toBeGreaterThanOrEqual(large.mode.bottom - 1)
    expect(large.chosen.left).toBe(large.mode.left)
    expect(large.toggle.top).toBeGreaterThanOrEqual(large.waiting.bottom - 1)
  })
})

describe('Button', () => {
  it('reports the press', async () => {
    const onPress = vi.fn()
    await press(await render(<Button label="Guardar" onPress={onPress} />), 'Pressable', 'Guardar')
    expect(onPress).toHaveBeenCalledOnce()
  })

  it('when disabled, does not respond and says so to the screen reader', async () => {
    Platform.OS = 'android'
    const screen = await render(<Button disabled label="Guardar" onPress={() => {}} />)
    const { disabled, accessibilityState } = find(screen, 'Pressable', 'Guardar').props
    expect(disabled).toBe(true)
    expect(accessibilityState).toEqual({ disabled: true, busy: false })
  })

  it('when busy, does not respond and says it is working', async () => {
    Platform.OS = 'android'
    const screen = await render(<Button busy label="Guardando…" onPress={() => {}} />)
    const { disabled, accessibilityState } = find(screen, 'Pressable', 'Guardando…').props
    expect(disabled).toBe(true)
    expect(accessibilityState).toEqual({ disabled: true, busy: true })
  })

  it('on iPhone, does not send the state that React Native would say in English', async () => {
    const screen = await render(<Button busy label="Guardando…" onPress={() => {}} />)
    const { accessibilityState } = find(screen, 'Pressable', 'Guardando…').props
    expect(accessibilityState).toEqual({ disabled: true, busy: undefined })
  })

  it('follows the system color scheme', async () => {
    const labelColor = async () => {
      const screen = await render(<Button variant="text" label="Ver" onPress={() => {}} />)
      return styleOf(findAll(screen, 'Text')[0]!).color
    }
    expect(await labelColor()).toBe(COLORS.light.accent)
    fakeSystem.scheme = 'dark'
    expect(await labelColor()).toBe(COLORS.dark.accent)
  })
})

describe('TextField', () => {
  it('gives the label, error and help to the screen reader', async () => {
    const screen = await render(
      <TextField
        label="Horas"
        value="27"
        onChange={() => {}}
        error="Use até 24."
        help="Opcional."
      />,
    )
    const { accessibilityLabel, accessibilityHint } = findAll(screen, 'TextInput')[0]!.props
    expect(accessibilityLabel).toBe('Horas')
    expect(accessibilityHint).toBe('Use até 24. Opcional.')
  })

  // The name cannot go in as accessibilityLabel: it would replace what the person wrote.
  it('on Android, the name comes from the text above the field', async () => {
    Platform.OS = 'android'
    const screen = await render(
      <>
        <TextField label="Senha" value="" onChange={() => {}} />
        <TextField label="Horas" value="27" onChange={() => {}} />
      </>,
    )
    const fields = findAll(screen, 'TextInput')
    expect(fields.map(({ props }) => props.accessibilityLabel)).toEqual([undefined, undefined])
    expect(fields.map(nameOf)).toEqual(['Senha', 'Horas'])
  })

  it('shows the error in words, not only on the border', async () => {
    const screen = await render(
      <TextField label="Horas" value="27" onChange={() => {}} error="Use até 24." />,
    )
    expect(styleOf(findAll(screen, 'TextInput')[0]!).borderColor).toBe(COLORS.light.danger)
    expect(() => find(screen, 'Text', 'Use até 24.')).not.toThrow()
  })

  it('announces the error when it appears or changes, only once on each system', async () => {
    function Hours() {
      const [value, setValue] = useState('1')
      const error = value === '' ? 'Diga quantas.' : Number(value) > 24 ? 'Use até 24.' : undefined
      return <TextField label="Horas" value={value} onChange={setValue} error={error} />
    }
    const type = async (...values: string[]) => {
      const screen = await render(<Hours />)
      for (const value of values) {
        const { onChangeText } = findAll(screen, 'TextInput')[0]!.props
        await act(async () => (onChangeText as (value: string) => void)(value))
      }
      return screen
    }

    await type('2')
    expect(fakeSystem.announcements).toEqual([])
    await type('27', '270', '')
    expect(fakeSystem.announcements).toEqual(['Use até 24.', 'Diga quantas.'])

    Platform.OS = 'android'
    const screen = await type('27')
    expect(fakeSystem.announcements).toHaveLength(2)
    const notices = findAll(screen, 'View').filter(
      (node) => node.props.accessibilityLiveRegion === 'polite',
    )
    expect(notices.map(textOf)).toEqual(['Use até 24.'])
  })

  it('the border changes with focus', async () => {
    const screen = await render(<TextField label="Horas" value="" onChange={() => {}} />)
    const field = findAll(screen, 'TextInput')[0]!
    expect(styleOf(field).borderColor).toBe(COLORS.light.outline)
    await act(async () => (field.props.onFocus as () => void)())
    expect(styleOf(findAll(screen, 'TextInput')[0]!).borderColor).toBe(COLORS.light.accent)
  })
})

describe('OptionList', () => {
  const options = [
    { value: 'yes', label: 'Sim' },
    { value: 'no', label: 'Não' },
  ] as const

  it('with single choice, replaces the option', async () => {
    const onSelect = vi.fn()
    const screen = await render(
      <OptionList label="Aconteceu?" options={options} selected="yes" onSelect={onSelect} />,
    )
    expect(findAll(screen, 'Pressable').map(isChecked)).toEqual([true, false])
    await press(screen, 'Pressable', 'Não')
    expect(onSelect).toHaveBeenCalledWith('no')
  })

  it('with multiple choice, checks and unchecks', async () => {
    const onSelect = vi.fn()
    const screen = await render(
      <OptionList
        multiple
        label="Quais?"
        options={options}
        selectedValues={['yes']}
        onSelect={onSelect}
      />,
    )
    expect(findAll(screen, 'Pressable').map(isChecked)).toEqual([true, false])
    await press(screen, 'Pressable', 'Não')
    expect(onSelect).toHaveBeenLastCalledWith(['yes', 'no'])
    await press(screen, 'Pressable', 'Sim')
    expect(onSelect).toHaveBeenLastCalledWith([])
  })
})

// On iPhone, React Native says “radio button”, “checkbox” and “checked” in English. The roles and states of
// VoiceOver itself come out in the device language.
it.each([
  ['android', false, 'radio', { checked: true }],
  ['android', true, 'checkbox', { checked: true }],
  ['ios', false, 'button', { selected: true }],
  ['ios', true, 'switch', { checked: true }],
] as const)(
  'on %s, with multiple: %s, the checked option is %s',
  async (platform, multiple, role, state) => {
    Platform.OS = platform
    const list = {
      label: 'Quais?',
      options: [{ value: 'yes', label: 'Sim' }],
      onSelect: () => {},
    }
    const screen = await render(
      multiple ? (
        <OptionList {...list} multiple selectedValues={['yes']} />
      ) : (
        <OptionList {...list} selected="yes" />
      ),
    )
    const { accessibilityRole, accessibilityState } = find(screen, 'Pressable', 'Sim').props
    expect([accessibilityRole, accessibilityState]).toEqual([role, state])
  },
)

describe('UndoNotice', () => {
  const build = (onUndo = () => {}, onClose = () => {}) =>
    render(
      <UndoNotice
        message="Registro apagado."
        undoText="Desfazer"
        onUndo={onUndo}
        closeText="Fechar aviso"
        onClose={onClose}
      />,
    )

  it('undoes and closes', async () => {
    const onUndo = vi.fn()
    const onClose = vi.fn()
    const screen = await build(onUndo, onClose)
    await press(screen, 'Pressable', 'Desfazer')
    expect(onUndo).toHaveBeenCalledOnce()
    expect(onClose).not.toHaveBeenCalled()
    await press(screen, 'Pressable', 'Fechar aviso')
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('is announced only once on each system', async () => {
    await build()
    expect(fakeSystem.announcements).toEqual(['Registro apagado.'])
    Platform.OS = 'android'
    await build()
    expect(fakeSystem.announcements).toHaveLength(1)
  })
})

describe('Sheet', () => {
  const build = (visible: boolean, onClose = () => {}) =>
    render(
      <Sheet visible={visible} title="Novo registro" closeText="Fechar" onClose={onClose}>
        {null}
      </Sheet>,
    )

  it('only appears when visible', async () => {
    expect(findAll(await build(false), 'Modal')).toEqual([])
    expect(findAll(await build(true), 'Modal')).toHaveLength(1)
  })

  it('covers the tab bar, so it does not leave room for it', async () => {
    const sheet = (
      <Sheet visible title="Novo registro" closeText="Fechar" onClose={() => {}}>
        {null}
      </Sheet>
    )
    const bottomOf = async (screen: ReactElement) => {
      const [modal] = findAll(await render(screen), 'Modal')
      return styleOf(findAll(modal!, 'ScrollView')[0]!.children[0] as TestInstance).paddingBottom
    }
    expect(await bottomOf(<InTab>{sheet}</InTab>)).toBe(await bottomOf(sheet))
  })

  it('closes with the button, with a press outside and with Back on Android', async () => {
    const onClose = vi.fn()
    const screen = await build(true, onClose)
    await press(screen, 'Pressable', 'Fechar')
    await press(screen, 'Pressable', '')
    await act(async () => (findAll(screen, 'Modal')[0]!.props.onRequestClose as () => void)())
    expect(onClose).toHaveBeenCalledTimes(3)
  })

  it('does not move with reduce motion on', async () => {
    expect(findAll(await build(true), 'Modal')[0]!.props.animationType).toBe('fade')
    fakeSystem.reduceMotion = true
    expect(findAll(await build(true), 'Modal')[0]!.props.animationType).toBe('none')
  })
})
