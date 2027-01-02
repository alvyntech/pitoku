import { act, createElement, Fragment } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { TestInstance } from 'test-renderer'

import Layout from '../app/_layout'
import type { Connection } from '@/data/database/connection'
import { testConnection } from '@/data/database/test-connection'
import { migrate } from '@/data/database/migrate'
import { createBackup } from '@/data/backup/backup'
import { summarizeDiary } from '@/data/backup/diary'
import { createRepositories } from '@/data/repositories'
import { SettingsScreen } from '@/features/settings/SettingsScreen'
import { SaveBackupScreen } from '@/features/backup/SaveBackupScreen'
import { RestoreBackupScreen } from '@/features/backup/RestoreBackupScreen'
import { useProfile } from '@/features/profile/ProfileGate'
import { Platform, fakeSystem } from './helpers/react-native'
import { find, render, textOf, press, findAll } from './helpers/render'

// The whole app on a real SQLite and a real cipher. Only the navigation and the files are fake.
const device = vi.hoisted(() => ({
  database: undefined as unknown,
  Screens: (): React.ReactNode => null,
  hasUnsavedText: false,
}))
const files = vi.hoisted(() => ({
  pickFile: vi.fn(),
  share: vi.fn(),
  saveToFolder: vi.fn(),
}))
const router = vi.hoisted(() => ({ navigate: vi.fn(), dismissTo: vi.fn() }))
vi.mock('@/features/backup/files', () => files)
vi.mock('@/data/backup/memory', () => ({ openMemory: async () => testConnection() }))
vi.mock('expo-crypto', () => ({ randomUUID: () => 'id' }))
vi.mock('@/data/database/database', () => ({
  openDatabase: async () => ({ type: 'open', database: device.database }),
}))
vi.mock('expo-status-bar', () => ({ StatusBar: () => null }))
vi.mock('expo-system-ui', () => ({ setBackgroundColorAsync: async () => undefined }))
vi.mock('expo-router', async () => ({
  DefaultTheme: { colors: {} },
  Stack: Object.assign(
    () => createElement(device.Screens),
    (await import('./helpers/expo-router-stack')).stackParts,
  ),
  ThemeProvider: Fragment,
  useRouter: () => router,
  usePreventRemove: (prevent: boolean) => {
    device.hasUnsavedText = prevent
    return () => {}
  },
}))

const PASSWORD = 'girafa azul no telhado'
// In device time: the screen shows the local day, and in UTC it would change with the time zone.
const NOW = new Date(2026, 2, 10, 15)

async function diary(nickname?: string): Promise<Connection> {
  const connection = testConnection()
  await migrate(connection)
  if (!nickname) return connection
  const { profiles, entries } = createRepositories(connection, {
    newId: () => `${nickname}-${Math.random()}`,
    now: () => NOW,
  })
  const { id } = await profiles.create({ nickname, grade: 8, region: 'br' })
  await entries.create(id, { type: 'full_day', date: '2026-03-09' })
  return connection
}
const backupOf = async (nickname: string) => createBackup(await diary(nickname), PASSWORD, NOW)

let connection: Connection

function Profile() {
  return createElement('Profile', { nickname: useProfile().nickname })
}

beforeEach(async () => {
  vi.clearAllMocks()
  connection = await diary('Bia')
  device.database = connection
  Platform.OS = 'ios'
  fakeSystem.alerts = []
})

/** The database and the cipher answer in a later turn of the event loop. */
async function waitForText(app: TestInstance, text: string) {
  for (let turn = 0; turn < 300 && !textOf(app).includes(text); turn++) {
    await act(async () => new Promise<void>((resolve) => setTimeout(resolve, 10)))
  }
  expect(textOf(app)).toContain(text)
}

async function openApp(TestedScreen: () => React.ReactNode, text: string) {
  device.Screens = TestedScreen
  const app = await render(<Layout />)
  await waitForText(app, text)
  return app
}

const write = (app: TestInstance, label: string, text: string) =>
  act(async () =>
    (find(app, 'TextInput', label).props.onChangeText as (value: string) => void)(text),
  )

const savedNickname = async () => (await summarizeDiary(connection))?.nickname

it('Settings leads to saving and restoring a backup', async () => {
  const app = await openApp(SettingsScreen, 'Cópia do diário')
  await press(app, 'Pressable', 'Guardar uma cópia')
  expect(router.navigate).toHaveBeenLastCalledWith('/save-backup')
  await press(app, 'Pressable', 'Trazer uma cópia')
  expect(router.navigate).toHaveBeenLastCalledWith('/restore-backup')
})

describe('saving a backup', () => {
  const create = async (app: TestInstance, password: string, repeated = password) => {
    await write(app, 'Crie uma senha para a cópia', password)
    await write(app, 'Escreva a senha de novo', repeated)
    await press(app, 'Pressable', 'Criar a cópia')
  }

  it('warns, before creating it, that the password cannot be recovered', async () => {
    const app = await openApp(SaveBackupScreen, 'Criar a cópia')
    expect(textOf(app)).toContain('A senha não pode ser recuperada, nem por nós.')
    expect(textOf(app)).toContain('Guarde o arquivo fora deste aparelho.')
  })

  it('does not create it with a short or mismatched password', async () => {
    const app = await openApp(SaveBackupScreen, 'Criar a cópia')
    await create(app, 'girafa')
    expect(textOf(app)).toContain('Use pelo menos 10 caracteres.')
    await create(app, PASSWORD, 'girafa azul')
    expect(textOf(app)).toContain('As duas senhas estão diferentes.')
    expect(textOf(app)).not.toContain('A cópia está pronta')
  })

  it('hides the password until the person asks to see it, and asks before leaving with it written', async () => {
    const app = await openApp(SaveBackupScreen, 'Criar a cópia')
    const hidden = () =>
      findAll(app, 'TextInput').map(({ props }) => props.secureTextEntry as boolean)
    expect(hidden()).toEqual([true, true])
    await press(app, 'Pressable', 'Mostrar a senha')
    expect(hidden()).toEqual([false, false])
    expect(device.hasUnsavedText).toBe(false)
    await write(app, 'Crie uma senha para a cópia', 'g')
    expect(device.hasUnsavedText).toBe(true)
  })

  it('on iPhone, delivers the backup through the share sheet', async () => {
    const app = await openApp(SaveBackupScreen, 'Criar a cópia')
    await create(app, PASSWORD)
    await waitForText(app, 'A cópia está pronta')
    expect(textOf(app)).not.toContain('Salvar em uma pasta')
    await press(app, 'Pressable', 'Compartilhar ou salvar')

    const [bytes, name] = files.share.mock.calls[0] as [Uint8Array, string]
    expect(name).toMatch(/^pitoku-\d{4}-\d\d-\d\d\.pitoku$/)
    expect(Buffer.from(bytes).includes('Bia')).toBe(false)
    expect(device.hasUnsavedText).toBe(false)
  })

  it('on Android, also saves to a folder, says if it fails and lets the family try again', async () => {
    Platform.OS = 'android'
    const app = await openApp(SaveBackupScreen, 'Criar a cópia')
    await create(app, PASSWORD)
    await waitForText(app, 'A cópia está pronta')

    files.saveToFolder.mockRejectedValueOnce(new Error('no space'))
    await press(app, 'Pressable', 'Salvar em uma pasta')
    await waitForText(app, 'Não foi possível guardar o arquivo aí.')

    files.saveToFolder.mockResolvedValueOnce(false)
    await press(app, 'Pressable', 'Salvar em uma pasta')
    await waitForText(app, 'A cópia está pronta')

    files.saveToFolder.mockResolvedValueOnce(true)
    await press(app, 'Pressable', 'Salvar em uma pasta')
    await waitForText(app, 'A cópia está na pasta escolhida')
    expect(textOf(app)).not.toContain('a cópia se perde')
  })

  it('after saving, giving up on another folder or sharing does not hide that it is saved', async () => {
    Platform.OS = 'android'
    const app = await openApp(SaveBackupScreen, 'Criar a cópia')
    await create(app, PASSWORD)
    await waitForText(app, 'a cópia se perde')
    files.saveToFolder.mockResolvedValueOnce(true)
    await press(app, 'Pressable', 'Salvar em uma pasta')
    await waitForText(app, 'A cópia está na pasta escolhida')

    files.saveToFolder.mockResolvedValueOnce(false)
    await press(app, 'Pressable', 'Salvar em uma pasta')
    await press(app, 'Pressable', 'Compartilhar')
    expect(files.share).toHaveBeenCalledOnce()
    expect(textOf(app)).toContain('A cópia está na pasta escolhida')
    expect(textOf(app)).not.toContain('a cópia se perde')
  })
})

describe('restoring a backup', () => {
  const withBackup = async (file: Uint8Array) => {
    files.pickFile.mockResolvedValueOnce(file)
    const app = await openApp(
      () => (
        <>
          <Profile />
          <RestoreBackupScreen />
        </>
      ),
      'Escolher o arquivo',
    )
    await press(app, 'Pressable', 'Escolher o arquivo')
    return app
  }
  const open = async (app: TestInstance, password: string) => {
    await write(app, 'Senha da cópia', password)
    await press(app, 'Pressable', 'Abrir a cópia')
  }

  it('shows both diaries, asks again and only then replaces', async () => {
    const app = await withBackup(await backupOf('Léo'))
    await open(app, PASSWORD)
    await waitForText(app, 'Confira a cópia')
    expect(textOf(app)).toContain('Diário de Léo, com 1 registro, 0 metas e 0 apoios.')
    expect(textOf(app)).toContain('Data da cópia: terça-feira, 10 de março')
    expect(textOf(app)).toContain('Diário de Bia, com 1 registro')
    expect(await savedNickname()).toBe('Bia')

    await press(app, 'Pressable', 'Trocar pelo diário da cópia')
    expect(fakeSystem.alerts).toMatchObject([{ title: 'Trocar o diário?' }])
    expect(await savedNickname()).toBe('Bia')

    await act(async () => fakeSystem.alerts[0]!.buttons[1]!.onPress!())
    // The screen goes back to its start and the rest of the app shows the new diary, without reopening.
    await waitForText(app, 'Escolher o arquivo')
    expect(await savedNickname()).toBe('Léo')
    expect(findAll(app, 'Profile')[0]?.props.nickname).toBe('Léo')
    expect(router.dismissTo).toHaveBeenCalledWith('/')
    expect(fakeSystem.alerts[1]?.title).toBe('Diário restaurado')
  })

  it('keeping the current diary replaces nothing', async () => {
    const app = await withBackup(await backupOf('Léo'))
    await open(app, PASSWORD)
    await waitForText(app, 'Confira a cópia')
    await press(app, 'Pressable', 'Manter o diário atual')
    expect(textOf(app)).toContain('Escolher o arquivo')
    expect(await savedNickname()).toBe('Bia')
  })

  it('with the wrong password, says so, changes nothing and lets the family try again', async () => {
    const app = await withBackup(await backupOf('Léo'))
    await open(app, 'outra senha qualquer')
    await waitForText(app, 'A senha não abriu esta cópia.')
    expect(await savedNickname()).toBe('Bia')
    await open(app, PASSWORD)
    await waitForText(app, 'Confira a cópia')
  })

  it('a truncated file is rejected before the password is requested', async () => {
    const app = await withBackup((await backupOf('Léo')).slice(0, 100))
    await waitForText(app, 'Falta uma parte deste arquivo.')
    expect(findAll(app, 'TextInput')).toEqual([])
  })

  it('if the replacement fails, says so and keeps the diary', async () => {
    const app = await withBackup(await backupOf('Léo'))
    await open(app, PASSWORD)
    await waitForText(app, 'Confira a cópia')
    await connection.execAsync(
      "CREATE TRIGGER failure BEFORE INSERT ON profile BEGIN SELECT RAISE(ABORT, 'disk full'); END",
    )
    await press(app, 'Pressable', 'Trocar pelo diário da cópia')
    await act(async () => fakeSystem.alerts[0]!.buttons[1]!.onPress!())
    await waitForText(app, 'Não foi possível trazer a cópia agora.')
    expect(await savedNickname()).toBe('Bia')
    expect(router.dismissTo).not.toHaveBeenCalled()
  })
})

it('on a new device, restores the backup from onboarding, without creating a diary first', async () => {
  connection = await diary()
  device.database = connection
  files.pickFile.mockResolvedValueOnce(await backupOf('Léo'))
  const app = await openApp(Profile, 'Já tenho uma cópia')
  await press(app, 'Pressable', 'Já tenho uma cópia')
  await press(app, 'Pressable', 'Escolher o arquivo')
  await write(app, 'Senha da cópia', PASSWORD)
  await press(app, 'Pressable', 'Abrir a cópia')
  await waitForText(app, 'Confira a cópia')
  expect(textOf(app)).not.toContain('Neste aparelho')
  await press(app, 'Pressable', 'Usar este diário')

  for (let turn = 0; turn < 300 && findAll(app, 'Profile').length === 0; turn++) {
    await act(async () => new Promise<void>((resolve) => setTimeout(resolve, 10)))
  }
  expect(findAll(app, 'Profile')[0]?.props.nickname).toBe('Léo')
  expect(await savedNickname()).toBe('Léo')
})
