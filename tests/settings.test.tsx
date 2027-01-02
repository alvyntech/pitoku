import { act, createElement, Fragment } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { TestInstance } from 'test-renderer'

import Layout from '../app/_layout'
import type { Connection } from '@/data/database/connection'
import { testConnection } from '@/data/database/test-connection'
import { migrate } from '@/data/database/migrate'
import { COLORS } from '@/design-system/tokens'
import { SettingsScreen } from '@/features/settings/SettingsScreen'
import { ComponentsScreen } from '@/features/components/ComponentsScreen'
import { useProfile } from '@/features/profile/ProfileGate'
import { contrast } from './helpers/contrast'
import { backgroundOf } from './helpers/background'
import { changeDeviceScheme, changeDeviceMotion, fakeSystem } from './helpers/react-native'
import {
  find,
  unmountAll,
  isChecked,
  styleOf,
  render,
  textOf,
  press,
  findAll,
} from './helpers/render'

// The whole app on a real SQLite. The encrypted opening, the navigation and the disk are fake.
const device = vi.hoisted(() => ({
  database: undefined as unknown,
  Screens: (): React.ReactNode => null,
  disk: new Map<string, string>(),
  diskFull: false,
  mounts: 0,
  navigate: vi.fn(),
}))
const FILE = '/app/SQLite/pitoku.appearance.json'

vi.mock('expo-sqlite', () => ({ defaultDatabaseDirectory: '/app/SQLite' }))
vi.mock('expo-file-system', () => ({
  Directory: class {
    constructor(readonly uri: string) {}
  },
  File: class {
    readonly path: string
    constructor(folder: { uri: string }, name: string) {
      this.path = `${folder.uri.replace('file://', '')}/${name}`
    }
    get exists() {
      return device.disk.has(this.path)
    }
    create() {
      if (device.diskFull) throw new Error('disk full')
      device.disk.set(this.path, '')
    }
    textSync() {
      const content = device.disk.get(this.path)
      if (content === undefined) throw new Error('does not exist')
      return content
    }
    writeSync(content: string) {
      if (device.diskFull) throw new Error('disk full')
      device.disk.set(this.path, content)
    }
  },
}))
vi.mock('expo-crypto', () => ({ randomUUID: () => 'id' }))
vi.mock('@/data/database/database', () => ({
  openDatabase: async () => ({ type: 'open', database: device.database }),
}))
vi.mock('expo-status-bar', () => ({ StatusBar: () => null }))
vi.mock('expo-system-ui', () => ({ setBackgroundColorAsync: async () => undefined }))
vi.mock('expo-router', async () => ({
  DefaultTheme: { colors: {} },
  Stack: Object.assign(
    ({ screenOptions }: { screenOptions: object }) =>
      createElement('Stack', screenOptions, createElement(device.Screens)),
    (await import('./helpers/expo-router-stack')).stackParts,
  ),
  ThemeProvider: ({ children }: { children: React.ReactNode }) =>
    createElement(Fragment, null, children),
  useRouter: () => ({ navigate: device.navigate }),
}))

let connection: Connection

/** A screen that stayed open under Settings. */
function OtherScreen() {
  const { nickname, grade } = useProfile()
  return createElement('OtherScreen', { nickname, grade, ref: countMount })
}
const countMount = (node: unknown) => void (node && device.mounts++)

function Screens() {
  return (
    <>
      <OtherScreen />
      <SettingsScreen />
    </>
  )
}

function SettingsAndComponents() {
  return (
    <>
      <SettingsScreen />
      <ComponentsScreen />
    </>
  )
}

beforeEach(async () => {
  connection = testConnection()
  await migrate(connection)
  await connection.runAsync(
    "INSERT INTO profile (id, nickname, grade, region, created_at) VALUES ('p1', 'Léo', 8, 'br', '2026-03-10T15:00:00.000Z')",
    [],
  )
  device.database = connection
  device.disk.clear()
  Object.assign(device, { diskFull: false, mounts: 0 })
  device.Screens = Screens
  Object.assign(fakeSystem, {
    scheme: 'light',
    forcedScheme: 'auto',
    reduceMotion: false,
    alerts: [],
    focuses: [],
  })
})

afterEach(unmountAll)

// The test database answers in a later turn of the event loop.
const wait = () => act(async () => new Promise<void>((resolve) => setTimeout(resolve, 20)))

async function openApp() {
  const app = await render(<Layout />)
  await wait()
  return app
}

const titleColor = (app: TestInstance) => styleOf(find(app, 'Text', 'Perfil')).color
const animation = (app: TestInstance) => findAll(app, 'Stack')[0]!.props.animation
const checked = (app: TestInstance) =>
  findAll(app, 'Pressable')
    .filter(isChecked)
    .map((node) => textOf(findAll(node, 'Text')[0]!))
const savedProfile = () =>
  connection.getFirstAsync('SELECT nickname, grade, region FROM profile', [])
const write = (app: TestInstance, text: string) =>
  act(async () =>
    (find(app, 'TextInput', 'Apelido').props.onChangeText as (value: string) => void)(text),
  )

describe('light or dark mode', () => {
  it('with no choice, follows the device, even when it changes with the app open', async () => {
    const app = await openApp()
    expect(checked(app)).toEqual(['Como no aparelho', 'Como no aparelho'])
    expect(titleColor(app)).toBe(COLORS.light.text)
    await act(async () => changeDeviceScheme('dark'))
    expect(titleColor(app)).toBe(COLORS.dark.text)
  })

  it('when fixed, applies at once, does not change with the device and stays after reopening', async () => {
    const app = await openApp()
    await press(app, 'Pressable', 'Sempre escuro')
    expect(titleColor(app)).toBe(COLORS.dark.text)
    expect(device.mounts).toBe(1)

    await act(async () => changeDeviceScheme('dark'))
    await act(async () => changeDeviceScheme('light'))
    expect(titleColor(app)).toBe(COLORS.dark.text)

    fakeSystem.forcedScheme = 'auto' // The system forgets this when the app closes.
    const reopened = await openApp()
    expect(titleColor(reopened)).toBe(COLORS.dark.text)
    expect(checked(reopened)).toEqual(['Sempre escuro', 'Como no aparelho'])
  })

  it('can go back to following the device', async () => {
    const app = await openApp()
    await press(app, 'Pressable', 'Sempre escuro')
    await press(
      findAll(app, 'View').find((node) => node.props.accessibilityRole === 'radiogroup')!,
      'Pressable',
      'Como no aparelho',
    )
    expect(titleColor(app)).toBe(COLORS.light.text)
  })

  it('the internal components screen shows and changes the same mode', async () => {
    device.Screens = SettingsAndComponents
    const app = await openApp()
    await press(app, 'Pressable', 'Sempre escuro')
    expect(checked(app)).toEqual(expect.arrayContaining(['Sempre escuro', 'Escuro']))

    await press(app, 'Pressable', 'Claro')
    expect(checked(app)).toEqual(expect.arrayContaining(['Sempre claro', 'Claro']))
    expect(titleColor(app)).toBe(COLORS.light.text)
  })
})

describe('motion', () => {
  it('follows the device, even when it changes with the app open', async () => {
    const app = await openApp()
    expect(animation(app)).toBeUndefined()
    await act(async () => changeDeviceMotion(true))
    expect(animation(app)).toBe('none')
  })

  it('reduced only in Pitoku, for screens and sheets, at once, and stays after reopening', async () => {
    const app = await openApp()
    await press(app, 'Pressable', 'ReduzidoAs telas trocam sem animação.')
    expect(animation(app)).toBe('none')
    await press(app, 'Pressable', 'Mudar o ano escolar')
    expect(findAll(app, 'Modal')[0]!.props.animationType).toBe('none')
    expect(animation(await openApp())).toBe('none')
  })

  it('does not offer to turn animation on against the device', async () => {
    fakeSystem.reduceMotion = true
    const app = await openApp()
    const [, group] = findAll(app, 'View').filter(
      (node) => node.props.accessibilityRole === 'radiogroup',
    )
    for (const option of findAll(group!, 'Pressable')) {
      await act(async () => (option.props.onPress as () => void)())
      expect(animation(app)).toBe('none')
    }
  })
})

describe('where the appearance is stored', () => {
  it('outside the database, with nothing from the profile', async () => {
    const app = await openApp()
    await press(app, 'Pressable', 'Sempre claro')
    expect([...device.disk]).toEqual([[FILE, JSON.stringify({ theme: 'light', motion: 'system' })]])
  })

  it('if it cannot be saved, it applies now and the screen says so', async () => {
    device.diskFull = true
    const app = await openApp()
    await press(app, 'Pressable', 'Sempre escuro')
    expect(titleColor(app)).toBe(COLORS.dark.text)
    expect(textOf(app)).toContain('não foi possível guardar')

    device.diskFull = false
    await press(app, 'Pressable', 'Sempre claro')
    expect(textOf(app)).not.toContain('não foi possível guardar')
  })

  it('a damaged file does not stop the app from opening', async () => {
    device.disk.set(FILE, '{"theme":')
    expect(checked(await openApp())).toEqual(['Como no aparelho', 'Como no aparelho'])
  })
})

describe('profile', () => {
  it('the new nickname shows at once on every screen, without rebuilding them', async () => {
    const app = await openApp()
    await press(app, 'Pressable', 'Mudar o apelido')
    await write(app, ' Leo ')
    await press(app, 'Pressable', 'Guardar apelido')
    await wait()
    expect(findAll(app, 'Modal')).toEqual([])
    expect(textOf(app)).toContain('Apelido: Leo')
    expect(findAll(app, 'OtherScreen')[0]!.props.nickname).toBe('Leo')
    expect(device.mounts).toBe(1)
    expect(await savedProfile()).toEqual({ nickname: 'Leo', grade: 8, region: 'br' })
  })

  it('without a nickname, says what is missing and does not save', async () => {
    const app = await openApp()
    await press(app, 'Pressable', 'Mudar o apelido')
    await write(app, '  ')
    await press(app, 'Pressable', 'Guardar apelido')
    expect(textOf(app)).toContain('Escreva um apelido para guardar.')
    expect(fakeSystem.focuses).toEqual(['Apelido'])
    expect(await savedProfile()).toMatchObject({ nickname: 'Léo' })
  })

  it('closing with a changed nickname asks first; without a change, it does not', async () => {
    const app = await openApp()
    await press(app, 'Pressable', 'Mudar o apelido')
    await press(app, 'Pressable', 'Fechar')
    expect(findAll(app, 'Modal')).toEqual([])
    expect(fakeSystem.alerts).toEqual([])

    await press(app, 'Pressable', 'Mudar o apelido')
    await write(app, 'Bia')
    await press(app, 'Pressable', 'Fechar')
    expect(fakeSystem.alerts[0]?.title).toBe('Sair sem guardar?')
    expect(findAll(app, 'Modal')).toHaveLength(1)
    await act(async () => fakeSystem.alerts[0]!.buttons[1]!.onPress!())
    expect(findAll(app, 'Modal')).toEqual([])
    expect(await savedProfile()).toMatchObject({ nickname: 'Léo' })
  })

  it('the grade is saved on press', async () => {
    const app = await openApp()
    await press(app, 'Pressable', 'Mudar o ano escolar')
    await press(app, 'Pressable', '9º ano')
    await wait()
    expect(textOf(app)).toContain('Ano escolar: 9º ano')
    expect(findAll(app, 'OtherScreen')[0]!.props.grade).toBe(9)
    expect(await savedProfile()).toEqual({ nickname: 'Léo', grade: 9, region: 'br' })
  })

  it('if it cannot be saved, keeps the previous one and says so', async () => {
    await connection.execAsync(
      "CREATE TRIGGER failure BEFORE UPDATE ON profile BEGIN SELECT RAISE(ABORT, 'disk full'); END",
    )
    const app = await openApp()
    await press(app, 'Pressable', 'Mudar o ano escolar')
    await press(app, 'Pressable', '9º ano')
    await wait()
    expect(textOf(app)).toContain('Não foi possível guardar o ano agora.')
    expect(textOf(app)).toContain('Ano escolar: 8º ano')

    await press(app, 'Pressable', 'Mudar o apelido')
    await write(app, 'Bia')
    await press(app, 'Pressable', 'Guardar apelido')
    await wait()
    expect(textOf(app)).toContain('O que você escreveu continua aqui.')
    expect(find(app, 'TextInput', 'Apelido').props.value).toBe('Bia')
  })

  it('shows the region without offering a choice that does not exist', async () => {
    const app = await openApp()
    expect(textOf(app)).toContain('Lugar da escola: Brasil · PEI / PAEE')
    expect(
      findAll(app, 'Pressable')
        .map(textOf)
        .filter((text) => /lugar|localidade|brasil/i.test(text)),
    ).toEqual([])
  })
})

it('brings together backup, restore and erase all, and says there are no sounds or notifications', async () => {
  const app = await openApp()
  for (const button of ['Guardar uma cópia', 'Trazer uma cópia', 'Ver como apagar tudo']) {
    find(app, 'Pressable', button)
  }
  expect(textOf(app)).toContain('não toca som e não envia notificações')
  expect(textOf(app)).not.toContain('Em construção')
})

it('Help is here', async () => {
  await press(await openApp(), 'Pressable', 'Ajuda')
  expect(device.navigate).toHaveBeenCalledExactlyOnceWith('/help')
})

it.each(['light', 'dark'] as const)('has AA contrast in %s mode', async (scheme) => {
  fakeSystem.scheme = scheme
  const app = await openApp()
  for (const pressed of [false, true]) {
    for (const text of findAll(app, 'Text')) {
      const color = styleOf(text).color as string
      expect(contrast(color, backgroundOf(text, pressed)), textOf(text)).toBeGreaterThanOrEqual(4.5)
    }
  }
})
