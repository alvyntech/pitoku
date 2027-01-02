import { act, useState } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { Platform, sistema } from '../../tests/apoio/react-native'
import {
  achar,
  estaMarcada,
  estiloDe,
  nomeDe,
  renderizar,
  textoDe,
  tocar,
  todos,
} from '../../tests/apoio/renderizar'
import { UndoNotice } from './UndoNotice'
import { Button } from './Button'
import { TextField } from './TextField'
import { Sheet } from './Sheet'
import { OptionList } from './OptionList'
import { COLORS } from './tokens'

beforeEach(() => {
  sistema.modo = 'light'
  sistema.reduzirMovimento = false
  sistema.anuncios = []
  Platform.OS = 'ios'
})

describe('Button', () => {
  it('reports the press', async () => {
    const onPress = vi.fn()
    await tocar(
      await renderizar(<Button label="Guardar" onPress={onPress} />),
      'Pressable',
      'Guardar',
    )
    expect(onPress).toHaveBeenCalledOnce()
  })

  it('when disabled, does not respond and says so to the screen reader', async () => {
    Platform.OS = 'android'
    const screen = await renderizar(<Button disabled label="Guardar" onPress={() => {}} />)
    const { disabled, accessibilityState } = achar(screen, 'Pressable', 'Guardar').props
    expect(disabled).toBe(true)
    expect(accessibilityState).toEqual({ disabled: true, busy: false })
  })

  it('when busy, does not respond and says it is working', async () => {
    Platform.OS = 'android'
    const screen = await renderizar(<Button busy label="Guardando…" onPress={() => {}} />)
    const { disabled, accessibilityState } = achar(screen, 'Pressable', 'Guardando…').props
    expect(disabled).toBe(true)
    expect(accessibilityState).toEqual({ disabled: true, busy: true })
  })

  it('on iPhone, does not send the state that React Native would say in English', async () => {
    const screen = await renderizar(<Button busy label="Guardando…" onPress={() => {}} />)
    const { accessibilityState } = achar(screen, 'Pressable', 'Guardando…').props
    expect(accessibilityState).toEqual({ disabled: true, busy: undefined })
  })

  it('follows the system color scheme', async () => {
    const labelColor = async () => {
      const screen = await renderizar(<Button variant="text" label="Ver" onPress={() => {}} />)
      return estiloDe(todos(screen, 'Text')[0]!).color
    }
    expect(await labelColor()).toBe(COLORS.light.accent)
    sistema.modo = 'dark'
    expect(await labelColor()).toBe(COLORS.dark.accent)
  })
})

describe('TextField', () => {
  it('gives the label, error and help to the screen reader', async () => {
    const screen = await renderizar(
      <TextField
        label="Horas"
        value="27"
        onChange={() => {}}
        error="Use até 24."
        help="Opcional."
      />,
    )
    const { accessibilityLabel, accessibilityHint } = todos(screen, 'TextInput')[0]!.props
    expect(accessibilityLabel).toBe('Horas')
    expect(accessibilityHint).toBe('Use até 24. Opcional.')
  })

  // O nome não pode ir como accessibilityLabel: ele entraria no lugar do que a pessoa escreveu.
  it('on Android, the name comes from the text above the field', async () => {
    Platform.OS = 'android'
    const screen = await renderizar(
      <>
        <TextField label="Senha" value="" onChange={() => {}} />
        <TextField label="Horas" value="27" onChange={() => {}} />
      </>,
    )
    const fields = todos(screen, 'TextInput')
    expect(fields.map(({ props }) => props.accessibilityLabel)).toEqual([undefined, undefined])
    expect(fields.map(nomeDe)).toEqual(['Senha', 'Horas'])
  })

  it('shows the error in words, not only on the border', async () => {
    const screen = await renderizar(
      <TextField label="Horas" value="27" onChange={() => {}} error="Use até 24." />,
    )
    expect(estiloDe(todos(screen, 'TextInput')[0]!).borderColor).toBe(COLORS.light.danger)
    expect(() => achar(screen, 'Text', 'Use até 24.')).not.toThrow()
  })

  it('announces the error when it appears or changes, only once on each system', async () => {
    function Hours() {
      const [value, setValue] = useState('1')
      const error = value === '' ? 'Diga quantas.' : Number(value) > 24 ? 'Use até 24.' : undefined
      return <TextField label="Horas" value={value} onChange={setValue} error={error} />
    }
    const type = async (...values: string[]) => {
      const screen = await renderizar(<Hours />)
      for (const value of values) {
        const { onChangeText } = todos(screen, 'TextInput')[0]!.props
        await act(async () => (onChangeText as (value: string) => void)(value))
      }
      return screen
    }

    await type('2')
    expect(sistema.anuncios).toEqual([])
    await type('27', '270', '')
    expect(sistema.anuncios).toEqual(['Use até 24.', 'Diga quantas.'])

    Platform.OS = 'android'
    const screen = await type('27')
    expect(sistema.anuncios).toHaveLength(2)
    const notices = todos(screen, 'View').filter(
      (node) => node.props.accessibilityLiveRegion === 'polite',
    )
    expect(notices.map(textoDe)).toEqual(['Use até 24.'])
  })

  it('the border changes with focus', async () => {
    const screen = await renderizar(<TextField label="Horas" value="" onChange={() => {}} />)
    const field = todos(screen, 'TextInput')[0]!
    expect(estiloDe(field).borderColor).toBe(COLORS.light.outline)
    await act(async () => (field.props.onFocus as () => void)())
    expect(estiloDe(todos(screen, 'TextInput')[0]!).borderColor).toBe(COLORS.light.accent)
  })
})

describe('OptionList', () => {
  const options = [
    { value: 'yes', rotulo: 'Sim' },
    { value: 'no', rotulo: 'Não' },
  ] as const

  it('with single choice, replaces the option', async () => {
    const onSelect = vi.fn()
    const screen = await renderizar(
      <OptionList label="Aconteceu?" options={options} selected="yes" onSelect={onSelect} />,
    )
    expect(todos(screen, 'Pressable').map(estaMarcada)).toEqual([true, false])
    await tocar(screen, 'Pressable', 'Não')
    expect(onSelect).toHaveBeenCalledWith('no')
  })

  it('with multiple choice, checks and unchecks', async () => {
    const onSelect = vi.fn()
    const screen = await renderizar(
      <OptionList
        multiple
        label="Quais?"
        options={options}
        selectedValues={['yes']}
        onSelect={onSelect}
      />,
    )
    expect(todos(screen, 'Pressable').map(estaMarcada)).toEqual([true, false])
    await tocar(screen, 'Pressable', 'Não')
    expect(onSelect).toHaveBeenLastCalledWith(['yes', 'no'])
    await tocar(screen, 'Pressable', 'Sim')
    expect(onSelect).toHaveBeenLastCalledWith([])
  })
})

// No iPhone, o React Native diz “radio button”, “checkbox” e “checked” em inglês. Os papéis e estados do
// próprio VoiceOver saem no idioma do aparelho.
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
      options: [{ value: 'yes', rotulo: 'Sim' }],
      onSelect: () => {},
    }
    const screen = await renderizar(
      multiple ? (
        <OptionList {...list} multiple selectedValues={['yes']} />
      ) : (
        <OptionList {...list} selected="yes" />
      ),
    )
    const { accessibilityRole, accessibilityState } = achar(screen, 'Pressable', 'Sim').props
    expect([accessibilityRole, accessibilityState]).toEqual([role, state])
  },
)

describe('UndoNotice', () => {
  const build = (onUndo = () => {}, onClose = () => {}) =>
    renderizar(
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
    await tocar(screen, 'Pressable', 'Desfazer')
    expect(onUndo).toHaveBeenCalledOnce()
    expect(onClose).not.toHaveBeenCalled()
    await tocar(screen, 'Pressable', 'Fechar aviso')
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('is announced only once on each system', async () => {
    await build()
    expect(sistema.anuncios).toEqual(['Registro apagado.'])
    Platform.OS = 'android'
    await build()
    expect(sistema.anuncios).toHaveLength(1)
  })
})

describe('Sheet', () => {
  const build = (visible: boolean, onClose = () => {}) =>
    renderizar(
      <Sheet visible={visible} title="Novo registro" closeText="Fechar" onClose={onClose}>
        {null}
      </Sheet>,
    )

  it('only appears when visible', async () => {
    expect(todos(await build(false), 'Modal')).toEqual([])
    expect(todos(await build(true), 'Modal')).toHaveLength(1)
  })

  it('closes with the button, with a press outside and with Back on Android', async () => {
    const onClose = vi.fn()
    const screen = await build(true, onClose)
    await tocar(screen, 'Pressable', 'Fechar')
    await tocar(screen, 'Pressable', '')
    await act(async () => (todos(screen, 'Modal')[0]!.props.onRequestClose as () => void)())
    expect(onClose).toHaveBeenCalledTimes(3)
  })

  it('does not move with reduce motion on', async () => {
    expect(todos(await build(true), 'Modal')[0]!.props.animationType).toBe('fade')
    sistema.reduzirMovimento = true
    expect(todos(await build(true), 'Modal')[0]!.props.animationType).toBe('none')
  })
})
