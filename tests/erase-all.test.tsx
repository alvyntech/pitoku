import { act, createElement, Fragment } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { TestInstance } from 'test-renderer'

import type { Connection } from '@/data/database/connection'
import { testConnection } from '@/data/database/test-connection'
import { migrate } from '@/data/database/migrate'
import { createBackup } from '@/data/backup/backup'
import { createRepositories } from '@/data/repositories'
import type { fakeSystem as FakeSystem } from './helpers/react-native'
import { find, render, textOf, press, findAll } from './helpers/render'

// The whole app, with the real opening and erasing, on a fake secure store and a fake disk. What is in
// them survives when the app reopens. SQLite is the one in Node, unencrypted: what matters here is what is
// left behind.
const device = vi.hoisted(() => ({
  Screens: (): React.ReactNode => null,
  secureStore: new Map<string, string>(),
  /** Each file by its path. The database file holds the key and the data. */
  disk: new Map<string, unknown>(),
  openConnections: 0,
  /** Paths that refuse to be deleted, as in a system error. */
  locked: new Set<string>(),
  secureStoreFails: false,
  diskFull: false,
  /** Reads and deletes, but does not save a new key. */
  secureStoreCannotSave: false,
  secureStoreCannotRead: false,
  databaseWontOpen: false,
  /** The secure store only answers after this. */
  secureStoreWait: Promise.resolve(),
  /** The database file starts as an unencrypted SQLite. */
  unencrypted: false,
}))
const pickFile = vi.hoisted(() => vi.fn<() => Promise<Uint8Array | null>>())
const router = vi.hoisted(() => ({ navigate: vi.fn(), dismissTo: vi.fn() }))

const HOME = '/app'
const FOLDER = `${HOME}/Documents/SQLite`
const DATABASE = `${FOLDER}/pitoku.db`
const APPEARANCE = `${FOLDER}/pitoku.appearance.json`
const MARKER = `${FOLDER}/pitoku.erasing`
const CACHE = `${HOME}/Library/Caches`

vi.mock('@/features/backup/files', () => ({ pickFile }))
vi.mock('@/data/backup/memory', async () => {
  const { testConnection } = await import('@/data/database/test-connection')
  return { openMemory: async () => testConnection() }
})
vi.mock('expo-crypto', async () => {
  const { randomBytes, randomUUID } = await import('node:crypto')
  return { randomUUID, getRandomBytesAsync: async (n: number) => new Uint8Array(randomBytes(n)) }
})
vi.mock('expo-secure-store', () => ({
  WHEN_UNLOCKED_THIS_DEVICE_ONLY: 0,
  getItemAsync: async (name: string) => {
    await device.secureStoreWait
    if (device.secureStoreCannotRead) throw new Error('secure store')
    return device.secureStore.get(name) ?? null
  },
  setItemAsync: async (name: string, value: string) => {
    if (device.secureStoreCannotSave) throw new Error('secure store')
    device.secureStore.set(name, value)
  },
  deleteItemAsync: async (name: string) => {
    if (device.secureStoreFails) throw new Error('secure store')
    device.secureStore.delete(name)
  },
}))
vi.mock('expo-sqlite', async () => {
  const { testConnection } = await import('@/data/database/test-connection')
  type FakeFile = { key?: string; connection: Connection }
  const path = (name: string) => `/app/Documents/SQLite/${name}`
  return {
    defaultDatabaseDirectory: '/app/Documents/SQLite',
    openDatabaseAsync: async (name: string) => {
      if (name === ':memory:') {
        return { getFirstAsync: async () => ({ cipher_version: '4' }), closeAsync: async () => {} }
      }
      const file = (device.disk.get(path(name)) ?? {
        connection: testConnection(),
      }) as FakeFile
      device.disk.set(path(name), file)
      device.openConnections++
      let closed = false
      const check = () => {
        if (closed) throw new Error('connection closed')
        return file.connection
      }
      return {
        execAsync: async (sql: string) => {
          if (!sql.startsWith('PRAGMA key')) return check().execAsync(sql)
          if (device.databaseWontOpen || (file.key ??= sql) !== sql)
            throw new Error('file is not a database')
        },
        runAsync: async (sql: string, values: []) => check().runAsync(sql, values),
        getFirstAsync: async (sql: string, values: [] = []) => check().getFirstAsync(sql, values),
        getAllAsync: async (sql: string, values: [] = []) => check().getAllAsync(sql, values),
        closeAsync: async () => {
          check()
          closed = true
          device.openConnections--
        },
      }
    },
    deleteDatabaseAsync: async (name: string) => {
      if (device.openConnections > 0) throw new Error('database open')
      if (device.locked.has(path(name))) throw new Error('locked')
      if (!device.disk.delete(path(name))) throw new Error('does not exist')
    },
  }
})
vi.mock('expo-file-system', async () => {
  const { posix } = await import('node:path')
  class Item {
    readonly path: string
    constructor(...parts: (string | { path: string })[]) {
      const texts = parts.map((part) =>
        typeof part === 'string' ? part.replace('file://', '') : part.path,
      )
      this.path = posix.join(...texts)
    }
    get name() {
      return posix.basename(this.path)
    }
    delete() {
      const inside = [...device.disk.keys()].filter(
        (key) => key === this.path || key.startsWith(`${this.path}/`),
      )
      if (inside.length === 0) throw new Error('does not exist')
      for (const key of inside) {
        if (device.locked.has(key)) throw new Error('locked')
        device.disk.delete(key)
      }
    }
  }
  class File extends Item {
    get exists() {
      return device.disk.has(this.path)
    }
    create() {
      if (device.diskFull) throw new Error('disk full')
      device.disk.set(this.path, '')
    }
    textSync() {
      const content = device.disk.get(this.path)
      if (typeof content !== 'string') throw new Error('does not exist')
      return content
    }
    writeSync(content: string) {
      device.disk.set(this.path, content)
    }
    open = () => ({
      readBytes: async () =>
        device.unencrypted
          ? new TextEncoder().encode('SQLite format 3\0')
          : new Uint8Array(16).fill(7),
      close: () => {},
    })
  }
  class Directory extends Item {
    get exists() {
      return this.names().length > 0
    }
    private names() {
      const prefix = `${this.path}/`
      return [...device.disk.keys()]
        .filter((key) => key.startsWith(prefix))
        .map((key) => key.slice(prefix.length))
    }
    list() {
      const folders = this.names().filter((name) => name.includes('/'))
      return [...new Set(folders.map((name) => name.split('/')[0]!))]
        .map((name): File | Directory => new Directory(this, name))
        .concat(
          this.names()
            .filter((name) => !name.includes('/'))
            .map((name) => new File(this, name)),
        )
    }
  }
  return {
    File,
    Directory,
    FileMode: { ReadOnly: 'r' },
    Paths: { cache: new Directory('/app/Library/Caches') },
  }
})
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
}))

beforeEach(() => {
  vi.clearAllMocks()
  device.secureStore.clear()
  device.disk.clear()
  device.locked.clear()
  Object.assign(device, {
    openConnections: 0,
    secureStoreFails: false,
    secureStoreCannotSave: false,
    secureStoreCannotRead: false,
    databaseWontOpen: false,
    secureStoreWait: Promise.resolve(),
    unencrypted: false,
    diskFull: false,
  })
})

let fakeSystem: typeof FakeSystem

async function waitForText(app: TestInstance, text: string) {
  for (let turn = 0; turn < 200 && !textOf(app).includes(text); turn++) {
    await act(async () => new Promise<void>((resolve) => setTimeout(resolve, 5)))
  }
  expect(textOf(app)).toContain(text)
}

/** Opens the app from scratch, with nothing in memory, on whatever is on the device. */
async function openApp(expected: string) {
  vi.resetModules()
  device.openConnections = 0
  ;({ fakeSystem } = await import('./helpers/react-native'))
  const { default: Layout } = await import('../app/_layout')
  const { EraseAllScreen } = await import('@/features/erase/EraseAllScreen')
  device.Screens = EraseAllScreen
  const app = await render(<Layout />)
  await waitForText(app, expected)
  return app
}

async function startDiary(app: TestInstance, nickname: string) {
  await act(async () =>
    (find(app, 'TextInput', 'Apelido').props.onChangeText as (value: string) => void)(nickname),
  )
  await press(app, 'Pressable', 'Escolher o ano escolar')
  await press(findAll(app, 'Modal')[0]!, 'Pressable', '3º ano')
  await press(app, 'Pressable', 'Abrir diário')
  await waitForText(app, `O diário de ${nickname} sai deste aparelho`)
}

async function appWithDiary() {
  const app = await openApp('Abrir diário')
  await startDiary(app, 'Léo')
  // What use leaves behind: the shared backup, the meeting PDF and the picked file.
  for (const path of [
    `${CACHE}/copias/pitoku-2026-03-10.pitoku`,
    `${CACHE}/Print/resumo.pdf`,
    `${HOME}/tmp/app-Inbox/antiga.pitoku`,
    `${DATABASE}-wal`,
  ]) {
    device.disk.set(path, 'data')
  }
  return app
}

const confirm = async (app: TestInstance) => {
  await press(app, 'Pressable', 'Apagar tudo')
  const { buttons } = fakeSystem.alerts.at(-1)!
  await act(async () => buttons.find(({ text }) => text === 'Apagar tudo')!.onPress!())
}

const paths = () => [...device.disk.keys()].sort()
const key = () => device.secureStore.get('pitoku.database-key')
const saved = () => ({ paths: paths(), key: key() })

/** Only the new database, with a key that is not the old one, and without any profile. */
async function expectEmptyDevice(oldKey: string | undefined) {
  expect(oldKey).toBeDefined()
  expect(paths()).toEqual([DATABASE])
  expect(key()).not.toBe(oldKey)
  const { connection } = device.disk.get(DATABASE) as { connection: Connection }
  expect(await connection.getAllAsync('SELECT * FROM profile', [])).toEqual([])
}

it('explains, offers the backup first and only erases after two presses', async () => {
  const app = await appWithDiary()
  const before = saved()
  await press(app, 'Pressable', 'Guardar uma cópia')
  expect(router.navigate).toHaveBeenLastCalledWith('/save-backup')

  await press(app, 'Pressable', 'Apagar tudo')
  const [question] = fakeSystem.alerts
  expect(question?.title).toBe('Apagar tudo agora?')
  expect(question?.buttons).toMatchObject([
    { text: 'Manter o diário', style: 'cancel' },
    { text: 'Apagar tudo', style: 'destructive' },
  ])
  expect(question?.buttons[0]?.onPress).toBeUndefined()
  expect(saved()).toEqual(before)
  expect(textOf(app)).toContain('O diário de Léo')
})

it('in Settings, the press only opens the screen', async () => {
  await appWithDiary()
  const before = saved()
  const { SettingsScreen } = await import('@/features/settings/SettingsScreen')
  const { default: Layout } = await import('../app/_layout')
  device.Screens = SettingsScreen
  const settings = await render(<Layout />)
  await waitForText(settings, 'Ver como apagar tudo')
  await press(settings, 'Pressable', 'Ver como apagar tudo')
  expect(router.navigate).toHaveBeenLastCalledWith('/erase-all')
  // Opening the app again already removes the PDF left behind, and nothing else.
  const withoutPdf = before.paths.filter((path) => !path.endsWith('.pdf'))
  expect(saved()).toEqual({ ...before, paths: withoutPdf })
})

it('erases the database, the key and the temporary files, goes back to onboarding and lets the family start again', async () => {
  const app = await appWithDiary()
  const oldKey = key()
  await confirm(app)
  await waitForText(app, 'Abrir diário')

  await expectEmptyDevice(oldKey)
  expect(router.dismissTo).toHaveBeenCalledWith('/')
  expect(fakeSystem.alerts.at(-1)?.title).toBe('Tudo foi apagado')

  await startDiary(app, 'Bia')
  const reopened = await openApp('O diário de Bia')
  expect(textOf(reopened)).not.toContain('Léo')
})

it('if it cannot even start, says that nothing was erased and keeps the diary', async () => {
  const app = await appWithDiary()
  const before = saved()
  device.diskFull = true
  await confirm(app)
  await waitForText(app, 'Nada foi apagado.')
  expect(saved()).toEqual(before)
  expect(router.dismissTo).not.toHaveBeenCalled()
  await openApp('O diário de Léo')
})

it.each([
  ['the secure store fails', () => (device.secureStoreFails = true)],
  ['the database does not go away', () => device.locked.add(DATABASE)],
  ['the -wal does not go away', () => device.locked.add(`${DATABASE}-wal`)],
  ['a PDF does not go away', () => device.locked.add(`${CACHE}/Print/resumo.pdf`)],
])('if %s, says what is left and finishes on retry', async (_, breakIt) => {
  const app = await appWithDiary()
  const oldKey = key()
  breakIt()
  await confirm(app)
  await waitForText(app, 'Falta terminar de apagar')
  expect(textOf(app)).not.toContain('Nada foi apagado')
  expect(paths()).toContain(MARKER)
  expect(fakeSystem.alerts.at(-1)?.title).not.toBe('Tudo foi apagado')

  device.secureStoreFails = false
  device.locked.clear()
  await press(app, 'Pressable', 'Tentar de novo')
  await waitForText(app, 'Abrir diário')
  await expectEmptyDevice(oldKey)
  expect(fakeSystem.alerts.at(-1)?.title).toBe('Tudo foi apagado')
})

it('takes the chosen appearance with it, and the app follows the device again at once', async () => {
  const app = await appWithDiary()
  device.disk.set(APPEARANCE, JSON.stringify({ theme: 'dark', motion: 'reduced' }))
  const reopened = await openApp('O diário de Léo')
  expect(fakeSystem.forcedScheme).toBe('dark')
  const oldKey = key()
  await confirm(reopened)
  await waitForText(reopened, 'Abrir diário')
  await expectEmptyDevice(oldKey)
  expect(fakeSystem.forcedScheme).toBe('auto')
  expect(textOf(app)).toContain('a aparência escolhida em Ajustes')
})

it('if the app closes midway, also forgets the appearance when it finishes', async () => {
  const app = await appWithDiary()
  device.disk.set(APPEARANCE, JSON.stringify({ theme: 'dark', motion: 'reduced' }))
  device.locked.add(DATABASE)
  device.locked.add(APPEARANCE)
  await confirm(app)
  await waitForText(app, 'Falta terminar de apagar')
  expect(paths()).toContain(APPEARANCE)

  device.locked.clear()
  await openApp('Abrir diário')
  expect(paths()).toEqual([DATABASE])
  expect(fakeSystem.forcedScheme).toBe('auto')
})

it('if the app closes midway, finishes before it opens the next diary', async () => {
  const app = await appWithDiary()
  const oldKey = key()
  device.locked.add(DATABASE)
  await confirm(app)
  await waitForText(app, 'Falta terminar de apagar')
  // The key is gone, and the file stayed. Without the marker, the app would say the diary has no key.
  expect(key()).toBeUndefined()

  device.locked.clear()
  await openApp('Abrir diário')
  await expectEmptyDevice(oldKey)
})

describe('if everything was erased and the new diary does not open', () => {
  const ALREADY_ERASED = 'Tudo foi apagado, como você pediu.'

  /** Keeps saying the same on retry, and the new diary starts when it can. */
  async function expectLaterStart(app: TestInstance, oldKey: string | undefined) {
    expect(textOf(app)).not.toContain('não apagou nada')
    await press(app, 'Pressable', 'Tentar de novo')
    await waitForText(app, 'Tentar de novo')
    expect(textOf(app)).toContain(ALREADY_ERASED)

    device.secureStoreCannotSave = false
    await press(app, 'Pressable', 'Tentar de novo')
    await waitForText(app, 'Abrir diário')
    await expectEmptyDevice(oldKey)
  }

  it('at that moment, the screen does not say that nothing was erased', async () => {
    const app = await appWithDiary()
    const oldKey = key()
    device.secureStoreCannotSave = true
    await confirm(app)
    await waitForText(app, ALREADY_ERASED)
    await expectLaterStart(app, oldKey)
  })

  it('also when the app reopens and finishes erasing', async () => {
    const app = await appWithDiary()
    const oldKey = key()
    device.locked.add(DATABASE)
    await confirm(app)
    await waitForText(app, 'Falta terminar de apagar')

    device.locked.clear()
    device.secureStoreCannotSave = true
    await expectLaterStart(await openApp(ALREADY_ERASED), oldKey)
  })

  it('and, if the app reopens after it finished, the text is still true', async () => {
    const app = await appWithDiary()
    device.secureStoreCannotSave = true
    await confirm(app)
    await waitForText(app, ALREADY_ERASED)
    const reopened = await openApp('Esta falha não apagou nada.')
    expect(textOf(reopened)).not.toContain('Nada foi apagado')
  })
})

it('a failure without an erase request does not say that it erased', async () => {
  await appWithDiary()
  device.secureStore.clear()
  const app = await openApp('O diário está aqui, mas sem a chave')
  expect(textOf(app)).toContain('Esta falha não apagou nada.')
  expect(textOf(app)).not.toContain('Tudo foi apagado')
})

describe('when the diary does not open', () => {
  const PASSWORD = 'girafa azul no telhado'
  const WAYS_OUT = ['Trazer uma cópia', 'Começar de novo']
  const buttons = (app: TestInstance) => findAll(app, 'Pressable').map(textOf)
  type FakeFile = { key?: string; connection: Connection }
  const databaseFile = () => device.disk.get(DATABASE) as FakeFile

  async function biaBackup() {
    const connection = testConnection()
    await migrate(connection)
    let id = 0
    const { profiles, entries } = createRepositories(connection, {
      newId: () => `bia-${++id}`,
      now: () => new Date(2026, 2, 10, 15),
    })
    const profile = await profiles.create({ nickname: 'Bia', grade: 8, region: 'br' })
    await entries.create(profile.id, { type: 'worked', date: '2026-03-09', note: 'A pausa.' })
    return createBackup(connection, PASSWORD, new Date(2026, 2, 10, 15))
  }

  const FAILURES: [string, string, () => unknown][] = [
    ['without the key', 'mas sem a chave', () => device.secureStore.clear()],
    ['with the file damaged', 'Não foi possível abrir', () => (databaseFile().key = 'other')],
    ['with the file unencrypted', 'está sem proteção', () => (device.unencrypted = true)],
    [
      'when it opens, but the profile cannot be read',
      'Não foi possível abrir',
      () =>
        databaseFile().connection.execAsync(
          'ALTER TABLE profile RENAME COLUMN nickname TO unreadable',
        ),
    ],
  ]

  async function unopenableApp([, title, breakIt] = FAILURES[0]!) {
    await appWithDiary()
    await breakIt()
    return openApp(title)
  }

  /** Up to the check, with everything right. The first confirmation is still missing. */
  async function checkBackup(app: TestInstance, password = PASSWORD) {
    pickFile.mockResolvedValue(await biaBackup())
    await press(app, 'Pressable', 'Trazer uma cópia')
    await press(app, 'Pressable', 'Escolher o arquivo')
    await waitForText(app, 'Senha da cópia')
    await act(async () =>
      (find(app, 'TextInput', 'Senha da cópia').props.onChangeText as (v: string) => void)(
        password,
      ),
    )
    await press(app, 'Pressable', 'Abrir a cópia')
  }

  /** The unencrypted file stays readable until it is deleted. What is created later is encrypted. */
  function encryptNewFile() {
    const remove = device.disk.delete.bind(device.disk)
    vi.spyOn(device.disk, 'delete').mockImplementation((path) => {
      if (path === DATABASE) device.unencrypted = false
      return remove(path)
    })
  }

  /** The second press, in the system alert. */
  const answerAlert = async (label: string) => {
    const { buttons: options } = fakeSystem.alerts.at(-1)!
    await act(async () => options.find(({ text }) => text === label)!.onPress!())
  }

  describe.each(FAILURES)('%s', (...failure) => {
    it('offers the ways out, and no press before the second confirmation erases', async () => {
      const app = await unopenableApp(failure)
      const before = saved()
      expect(buttons(app)).toEqual(['Tentar de novo', ...WAYS_OUT])

      await press(app, 'Pressable', 'Começar de novo')
      expect(textOf(app)).toContain('ninguém consegue recuperar o que está nele')
      await press(app, 'Pressable', 'Apagar e começar de novo')
      expect(fakeSystem.alerts.at(-1)?.buttons).toMatchObject([
        { text: 'Não apagar', style: 'cancel' },
        { text: 'Apagar e começar de novo', style: 'destructive' },
      ])
      expect(fakeSystem.alerts.at(-1)?.buttons[0]?.onPress).toBeUndefined()
      expect(saved()).toEqual(before)
    })

    it('starting over erases everything and goes back to onboarding', async () => {
      const app = await unopenableApp(failure)
      const oldFile = databaseFile()
      await press(app, 'Pressable', 'Começar de novo')
      await press(app, 'Pressable', 'Apagar e começar de novo')
      encryptNewFile()
      await answerAlert('Apagar e começar de novo')
      await waitForText(app, 'Abrir diário')
      expect(paths()).toEqual([DATABASE])
      expect(databaseFile()).not.toBe(oldFile)
      expect(fakeSystem.alerts.at(-1)?.title).toBe('Tudo foi apagado')
      vi.restoreAllMocks()

      await startDiary(app, 'Caio')
      await openApp('O diário de Caio')
    })
  })

  it.each(FAILURES)('%s, restores the backup and the app works again', async (...failure) => {
    const app = await unopenableApp(failure)
    const before = saved()
    await checkBackup(app)
    await waitForText(app, 'Diário de Bia, com 1 registro')
    expect(textOf(app)).toContain('Um diário que o app não consegue abrir.')
    expect(textOf(app)).toContain('o que só estava nele se perde')
    await press(app, 'Pressable', 'Trocar pelo diário da cópia')
    expect(saved()).toEqual(before)

    encryptNewFile()
    await answerAlert('Apagar e trocar')
    await waitForText(app, 'O diário de Bia sai deste aparelho')
    vi.restoreAllMocks()
    expect(fakeSystem.alerts.at(-1)?.title).toBe('Diário restaurado')
    expect(paths()).toEqual([DATABASE])
    const reopened = await openApp('O diário de Bia')
    expect(textOf(reopened)).not.toContain('Léo')
  })

  it('a wrong password, a truncated file or giving up do not change what is on the device', async () => {
    const app = await unopenableApp()
    const before = saved()
    await checkBackup(app, 'senha que não é a dela')
    await waitForText(app, 'A senha não abriu esta cópia.')
    expect(saved()).toEqual(before)

    await press(app, 'Pressable', 'Escolher outro arquivo')
    pickFile.mockResolvedValue((await biaBackup()).slice(0, -20))
    await press(app, 'Pressable', 'Escolher o arquivo')
    await waitForText(app, 'Falta uma parte deste arquivo.')
    pickFile.mockResolvedValue(null)
    await press(app, 'Pressable', 'Escolher o arquivo')
    await press(app, 'Pressable', 'Fechar')
    expect(buttons(app)).toEqual(['Tentar de novo', ...WAYS_OUT])
    expect(saved()).toEqual(before)

    await checkBackup(app)
    await waitForText(app, 'Diário de Bia')
    await press(app, 'Pressable', 'Trocar pelo diário da cópia')
    expect(fakeSystem.alerts.at(-1)?.buttons[0]).toEqual({ text: 'Não trocar', style: 'cancel' })
    await press(app, 'Pressable', 'Escolher outro arquivo')
    await press(app, 'Pressable', 'Fechar')
    expect(saved()).toEqual(before)
  })

  it.each([
    [
      'the secure store does not answer',
      'ler a chave do diário',
      () => (device.secureStoreCannotRead = true),
    ],
    [
      'the diary is from a newer version',
      'precisa da versão mais nova',
      () => databaseFile().connection.execAsync('PRAGMA user_version = 999'),
    ],
    [
      'the diary opens, but a migration fails',
      'instale a versão mais recente',
      () => databaseFile().connection.execAsync('PRAGMA user_version = 1'),
    ],
  ])('if %s, does not offer to erase', async (...failure) => {
    const app = await unopenableApp(failure as (typeof FAILURES)[number])
    expect(buttons(app)).toEqual(['Tentar de novo'])
  })

  describe('if the failure was temporary, checks again and does not erase', () => {
    it.each([
      ['starting over', async () => undefined, 'Começar de novo'],
      ['restoring the backup', checkBackup, 'Trazer uma cópia'],
    ])('on %s', async (_, check, wayOut) => {
      await appWithDiary()
      const rightKey = databaseFile().key
      const before = saved().key
      databaseFile().key = 'other'
      const unopenedApp = await openApp('Não foi possível abrir')
      if (wayOut === 'Começar de novo') {
        await press(unopenedApp, 'Pressable', wayOut)
        await press(unopenedApp, 'Pressable', 'Apagar e começar de novo')
      } else {
        await check(unopenedApp)
        await waitForText(unopenedApp, 'Diário de Bia')
        await press(unopenedApp, 'Pressable', 'Trocar pelo diário da cópia')
      }
      databaseFile().key = rightKey
      await answerAlert(
        wayOut === 'Começar de novo' ? 'Apagar e começar de novo' : 'Apagar e trocar',
      )
      await waitForText(unopenedApp, 'O diário de Léo')
      expect(fakeSystem.alerts.at(-1)?.title).toBe('O diário abriu')
      expect(key()).toBe(before)
      expect(paths()).not.toContain(MARKER)
    })

    it('also when only the profile could not be read', async () => {
      const app = await unopenableApp(FAILURES[3])
      await press(app, 'Pressable', 'Começar de novo')
      await press(app, 'Pressable', 'Apagar e começar de novo')
      await databaseFile().connection.execAsync(
        'ALTER TABLE profile RENAME COLUMN unreadable TO nickname',
      )
      await answerAlert('Apagar e começar de novo')
      await waitForText(app, 'O diário de Léo')
      expect(paths()).not.toContain(MARKER)
    })

    it('if it is now the secure store that does not answer, it does not erase either', async () => {
      const app = await unopenableApp()
      const before = saved()
      await press(app, 'Pressable', 'Começar de novo')
      await press(app, 'Pressable', 'Apagar e começar de novo')
      device.secureStoreCannotRead = true
      await answerAlert('Apagar e começar de novo')
      await waitForText(app, 'Não foi possível ler a chave do diário')
      expect(buttons(app)).toEqual(['Tentar de novo'])
      expect(saved()).toEqual(before)

      device.secureStoreCannotRead = false
      await press(app, 'Pressable', 'Tentar de novo')
      await waitForText(app, 'mas sem a chave')
      expect(findAll(app, 'Modal')).toEqual([])
    })
  })

  it('if it cannot even start, says so and does not erase', async () => {
    const app = await unopenableApp()
    const before = saved()
    device.diskFull = true
    await press(app, 'Pressable', 'Começar de novo')
    await press(app, 'Pressable', 'Apagar e começar de novo')
    await answerAlert('Apagar e começar de novo')
    await waitForText(app, 'Nada foi apagado. Tente de novo.')
    expect(saved()).toEqual(before)
    await press(app, 'Pressable', 'Fechar')

    await checkBackup(app)
    await waitForText(app, 'Diário de Bia')
    await press(app, 'Pressable', 'Trocar pelo diário da cópia')
    await answerAlert('Apagar e trocar')
    await waitForText(app, 'Não foi possível trazer a cópia agora.')
    expect(saved()).toEqual(before)
  })

  it('two presses on the same question count as one', async () => {
    const app = await unopenableApp()
    await checkBackup(app)
    await waitForText(app, 'Diário de Bia')
    await press(app, 'Pressable', 'Trocar pelo diário da cópia')
    const confirmReplace = fakeSystem.alerts.at(-1)!.buttons[1]!.onPress!
    await act(async () => {
      confirmReplace()
      confirmReplace()
    })
    await waitForText(app, 'O diário de Bia')
    // Without the lock, the second request would also say that everything was erased.
    expect(fakeSystem.alerts.map(({ title }) => title)).toEqual([
      'Trocar o diário?',
      'Diário restaurado',
    ])
    await openApp('O diário de Bia')
  })

  describe('a second question, answered only later', () => {
    const titles = () => fakeSystem.alerts.map(({ title }) => title)

    it.each([FAILURES[0]!, FAILURES[3]!])(
      '%s, does not erase the new diary or say that the old one opened',
      async (...failure) => {
        const app = await unopenableApp(failure)
        await press(app, 'Pressable', 'Começar de novo')
        await press(app, 'Pressable', 'Apagar e começar de novo')
        await press(app, 'Pressable', 'Apagar e começar de novo')
        const second = fakeSystem.alerts[1]!.buttons[1]!.onPress!
        await answerAlert('Apagar e começar de novo')
        await waitForText(app, 'Abrir diário')
        await startDiary(app, 'Caio')
        const before = { ...saved(), notices: titles() }

        await act(async () => second())
        await act(async () => new Promise<void>((resolve) => setTimeout(resolve, 50)))
        expect({ ...saved(), notices: titles() }).toEqual(before)
        await openApp('O diário de Caio')
      },
    )

    it('in Erase all, it does not either', async () => {
      const app = await appWithDiary()
      await press(app, 'Pressable', 'Apagar tudo')
      await press(app, 'Pressable', 'Apagar tudo')
      const second = fakeSystem.alerts[0]!.buttons[1]!.onPress!
      await answerAlert('Apagar tudo')
      await waitForText(app, 'Abrir diário')
      await startDiary(app, 'Caio')
      const before = saved()
      await act(async () => second())
      await act(async () => new Promise<void>((resolve) => setTimeout(resolve, 50)))
      expect(saved()).toEqual(before)
      await openApp('O diário de Caio')
    })
  })

  it('the sheet does not close while the app works, so that the error message is not lost', async () => {
    const app = await unopenableApp()
    await press(app, 'Pressable', 'Começar de novo')
    await press(app, 'Pressable', 'Apagar e começar de novo')
    device.diskFull = true
    const { buttons: options } = fakeSystem.alerts.at(-1)!
    let releaseSecureStore = () => {}
    device.secureStoreWait = new Promise((resolve) => (releaseSecureStore = resolve))
    await act(async () => options[1]!.onPress!())
    await press(app, 'Pressable', 'Fechar')
    expect(findAll(app, 'Modal')).toHaveLength(1)

    releaseSecureStore()
    await waitForText(app, 'Nada foi apagado. Tente de novo.')
    await press(app, 'Pressable', 'Fechar')
    expect(findAll(app, 'Modal')).toEqual([])
  })

  it('if everything is already gone and the new diary does not open, does not offer to erase again', async () => {
    const app = await unopenableApp()
    await press(app, 'Pressable', 'Começar de novo')
    await press(app, 'Pressable', 'Apagar e começar de novo')
    device.databaseWontOpen = true
    await answerAlert('Apagar e começar de novo')
    await waitForText(app, 'Tudo foi apagado, como você pediu.')
    expect(textOf(app)).toContain('Não foi possível abrir o diário')
    expect(buttons(app)).toEqual(['Tentar de novo'])

    device.databaseWontOpen = false
    await press(app, 'Pressable', 'Tentar de novo')
    await waitForText(app, 'Abrir diário')
  })

  describe('if it is interrupted after the replacement is confirmed', () => {
    async function unfinishedReplacement(breakIt: () => unknown, expected: string) {
      const app = await unopenableApp()
      await checkBackup(app)
      await waitForText(app, 'Diário de Bia')
      await press(app, 'Pressable', 'Trocar pelo diário da cópia')
      breakIt()
      await answerAlert('Apagar e trocar')
      await waitForText(app, expected)
      return app
    }

    it.each([
      [
        'the old file does not go away',
        () => device.locked.add(DATABASE),
        'Falta terminar de apagar',
      ],
      [
        'the secure store does not save',
        () => (device.secureStoreCannotSave = true),
        'Tudo foi apagado, como',
      ],
    ])('%s: the backup goes in on retry', async (_, breakIt, expected) => {
      const app = await unfinishedReplacement(breakIt, expected)
      expect(textOf(app)).toContain('A cópia que você escolheu está pronta para entrar.')
      expect(buttons(app)).toEqual(['Tentar de novo'])
      device.locked.clear()
      device.secureStoreCannotSave = false
      await press(app, 'Pressable', 'Tentar de novo')
      await waitForText(app, 'O diário de Bia')
      expect(fakeSystem.alerts.at(-1)?.title).toBe('Diário restaurado')
    })

    it('if the app closes, finishes erasing and opens on onboarding, which restores the backup', async () => {
      await unfinishedReplacement(() => device.locked.add(DATABASE), 'Falta terminar de apagar')
      device.locked.clear()
      const app = await openApp('Abrir diário')
      expect(paths()).toEqual([DATABASE])
      expect(buttons(app)).toContain('Já tenho uma cópia')
    })

    it('if the backup does not go in, says so, and onboarding lets the family try again', async () => {
      const app = await unopenableApp()
      await checkBackup(app)
      await waitForText(app, 'Diário de Bia')
      await press(app, 'Pressable', 'Trocar pelo diário da cópia')
      // The disk fills up just when the profile from the backup is written to the new diary.
      const save = device.disk.set.bind(device.disk)
      vi.spyOn(device.disk, 'set').mockImplementation((path, value) => {
        const newFile = value as FakeFile
        if (path === DATABASE && newFile.connection) {
          const { runAsync } = newFile.connection
          newFile.connection.runAsync = async (sql, values) => {
            if (sql.startsWith('INSERT INTO profile')) throw new Error('disk full')
            return runAsync.call(newFile.connection, sql, values)
          }
        }
        return save(path, value)
      })
      await answerAlert('Apagar e trocar')
      await waitForText(app, 'Já tenho uma cópia')
      vi.restoreAllMocks()
      expect(fakeSystem.alerts.at(-1)?.title).toBe('A cópia não entrou')
      expect(await databaseFile().connection.getAllAsync('SELECT * FROM entry', [])).toEqual([])
    })
  })
})

it('a system file that does not leave the cache does not stop it from finishing', async () => {
  const app = await appWithDiary()
  const systemFile = `${CACHE}/Snapshots/tela.ktx`
  device.disk.set(systemFile, 'system')
  device.locked.add(systemFile)
  await confirm(app)
  await waitForText(app, 'Abrir diário')
  expect(paths()).toEqual([DATABASE, systemFile])
})
