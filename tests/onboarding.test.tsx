import { act, createElement, Fragment } from 'react'
import { beforeEach, expect, it, vi } from 'vitest'
import type { TestInstance } from 'test-renderer'

import Layout from '../app/_layout'
import type { Connection } from '@/data/database/connection'
import { testConnection } from '@/data/database/test-connection'
import { migrate } from '@/data/database/migrate'
import { useProfile } from '@/features/profile/ProfileGate'
import { fakeSystem } from './helpers/react-native'
import { find, optionsOf, render, textOf, press, findAll } from './helpers/render'

// The whole app on a real SQLite. Only the encrypted opening and the navigation are fake.
const device = vi.hoisted(() => ({
  database: undefined as unknown,
  Screens: (): React.ReactNode => null,
}))
let lastId = 0
vi.mock('expo-crypto', () => ({ randomUUID: () => `id-${++lastId}` }))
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
}))

let connection: Connection

function Today() {
  const { nickname, grade } = useProfile()
  return createElement('Today', { nickname, grade })
}

beforeEach(async () => {
  connection = testConnection()
  await migrate(connection)
  device.database = connection
  device.Screens = Today
  fakeSystem.focuses = []
  fakeSystem.scrolls = []
})

// The test database answers in a later turn of the event loop.
const wait = () => act(async () => new Promise<void>((resolve) => setTimeout(resolve, 20)))

async function openApp() {
  const app = await render(<Layout />)
  await wait()
  return app
}

const write = (app: TestInstance, text: string) =>
  act(async () =>
    (find(app, 'TextInput', 'Apelido').props.onChangeText as (value: string) => void)(text),
  )

const selectGrade = async (app: TestInstance, grade: string) => {
  await press(app, 'Pressable', 'Escolher o ano escolar')
  await press(findAll(app, 'Modal')[0]!, 'Pressable', grade)
}

const openDiary = async (app: TestInstance) => {
  await press(app, 'Pressable', 'Abrir diário')
  await wait()
}

const profiles = () =>
  connection.getAllAsync('SELECT nickname, grade, region FROM profile ORDER BY rowid', [])

it('without a profile, opens on onboarding; with a nickname and a grade, saves and goes to the app', async () => {
  const app = await openApp()
  expect(findAll(app, 'Today')).toEqual([])

  await write(app, ' Léo ')
  await selectGrade(app, '3º ano')
  expect(findAll(app, 'Modal')).toEqual([])
  find(app, 'Pressable', 'Ano escolar: 3º ano')
  await openDiary(app)

  expect(findAll(app, 'Today')[0]?.props).toMatchObject({ nickname: 'Léo', grade: 3 })
  expect(findAll(app, 'TextInput')).toEqual([])
  expect(await profiles()).toEqual([{ nickname: 'Léo', grade: 3, region: 'br' }])
})

it('with a saved profile, onboarding does not come back after reopening', async () => {
  const first = await openApp()
  await write(first, 'Léo')
  await selectGrade(first, '8º ano')
  await openDiary(first)

  const second = await openApp()

  expect(findAll(second, 'Today')[0]?.props).toMatchObject({ nickname: 'Léo', grade: 8 })
  expect(findAll(second, 'TextInput')).toEqual([])
})

it('asks only for the nickname and the grade', async () => {
  const app = await openApp()
  expect(findAll(app, 'TextInput').map(({ props }) => props.accessibilityLabel)).toEqual([
    'Apelido',
  ])
  expect(findAll(app, 'Pressable').map(textOf)).toEqual([
    'Escolher o ano escolar',
    'Abrir diário',
    'Já tenho uma cópia',
  ])
})

it('explains where the entries are kept, what the app does not replace and that the plan can wait', async () => {
  const text = textOf(await openApp())
  expect(text).toContain('ficam só neste aparelho')
  expect(text).toContain('Não substitui a escola, a equipe clínica nem orientação jurídica')
  expect(text).toContain('do PEI podem ficar para depois')
})

it('without a nickname, says what is missing and does not save', async () => {
  const app = await openApp()
  await write(app, '   ')
  await openDiary(app)
  expect(textOf(app)).toContain('Escreva um apelido para começar.')
  expect(await profiles()).toEqual([])

  await write(app, 'Léo')
  expect(textOf(app)).not.toContain('Escreva um apelido para começar.')
})

it('without a nickname, moves the focus and the scroll to the field', async () => {
  const app = await openApp()
  const measured = findAll(app, 'View').filter((node) => node.props.onLayout)
  expect(measured).toHaveLength(1)
  find(measured[0]!, 'TextInput', 'Apelido')
  await act(async () => measured[0]!.props.onLayout({ nativeEvent: { layout: { y: 340 } } }))
  expect(fakeSystem.focuses).toEqual([])

  await openDiary(app)
  expect(fakeSystem.focuses).toEqual(['Apelido'])
  expect(fakeSystem.scrolls).toEqual([340])
})

it('without the grade, opens the list of grades and does not save', async () => {
  const app = await openApp()
  await write(app, 'Léo')
  await openDiary(app)
  const [sheet] = findAll(app, 'Modal')
  expect(optionsOf(sheet!)).toHaveLength(14)
  expect(await profiles()).toEqual([])
})

it('if it cannot save, says so, keeps what was written and lets the family try again', async () => {
  const app = await openApp()
  await write(app, 'Léo')
  await selectGrade(app, '3º ano')
  await connection.execAsync(
    "CREATE TRIGGER failure BEFORE INSERT ON profile BEGIN SELECT RAISE(ABORT, 'disk full'); END",
  )
  await openDiary(app)
  expect(textOf(app)).toContain('Não foi possível guardar agora.')
  expect(find(app, 'TextInput', 'Apelido').props.value).toBe('Léo')

  await connection.execAsync('DROP TRIGGER failure')
  await openDiary(app)
  expect(findAll(app, 'Today')).toHaveLength(1)
  expect(await profiles()).toHaveLength(1)
})

it('if it cannot load the profile, does not offer to create another diary and lets the family try again', async () => {
  await connection.runAsync(
    "INSERT INTO profile (id, nickname, grade, region, created_at) VALUES ('p1', 'Léo', 8, 'br', '2026-03-10T15:00:00.000Z')",
    [],
  )
  let fail = true
  device.database = {
    ...connection,
    getFirstAsync: async (...query: Parameters<Connection['getFirstAsync']>) => {
      if (fail) throw new Error('read failed')
      return connection.getFirstAsync(...query)
    },
  }
  const app = await openApp()
  expect(textOf(app)).toContain('Não foi possível abrir o diário')
  expect(findAll(app, 'TextInput')).toEqual([])

  fail = false
  await press(app, 'Pressable', 'Tentar de novo')
  await wait()
  expect(findAll(app, 'Today')[0]?.props.nickname).toBe('Léo')
})
