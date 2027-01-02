import { act, createElement, Fragment, useEffect } from 'react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import Layout from '../app/_layout'
import type { Connection } from '@/data/database/connection'
import { testConnection } from '@/data/database/test-connection'
import { migrate } from '@/data/database/migrate'
import { createRepositories } from '@/data/repositories'
import type { Region } from '@/domain/region'
import { newDraft } from '@/domain/draft'
import { DiaryScreen } from '@/features/diary/DiaryScreen'
import { useRegion, useTexts } from '@/features/region/RegionProvider'
import { useEditProfile } from '@/features/profile/ProfileGate'
import { DEFAULT_REGION } from '@/regions'
import { unmountAll, render, textOf } from './helpers/render'

// The app on a real SQLite. The encrypted opening and the navigation are fake.
const device = vi.hoisted(() => ({
  database: undefined as unknown,
  Screens: (): React.ReactNode => null,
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
    () => createElement(device.Screens),
    (await import('./helpers/expo-router-stack')).stackParts,
  ),
  ThemeProvider: ({ children }: { children: React.ReactNode }) =>
    createElement(Fragment, null, children),
  useFocusEffect: (effect: () => void) => useEffect(effect, [effect]),
  useRouter: () => ({ navigate: () => {} }),
}))

// A made-up place, only to prove the switch. It is not a region of the app.
const FAKE_REGION: Region = {
  code: 'test',
  place: 'Lugar de teste',
  terms: {
    plan: { acronym: 'XYZ', name: 'Plano de Teste' },
    planLabel: 'XYZ',
    specialistTeacher: 'Professor(a) de teste',
    supportStaff: 'Apoio de teste',
  },
  grades: DEFAULT_REGION.grades.map((_, index) => `Etapa ${index}`),
  help: { terms: [], services: [], sources: [] },
}

const mounted = vi.fn()
let connection: Connection
/** Changes what is shown and saves the code in the profile, as the choice in Settings will do. */
let switchTo: (region: Region) => Promise<void>

function OtherScreen() {
  const { region, switchRegion } = useRegion()
  const editProfile = useEditProfile()
  useEffect(() => {
    switchTo = async (next) => {
      switchRegion(next)
      await editProfile({ region: next.code })
    }
  })
  useEffect(() => void mounted(), [])
  return createElement('Text', null, region.grades[8])
}

function ScreenWithTerms() {
  return createElement('Text', null, useTexts().onboarding.notices.plan)
}

function Screens() {
  return createElement(
    Fragment,
    null,
    createElement(ScreenWithTerms),
    createElement(OtherScreen),
    createElement(DiaryScreen),
  )
}

async function open() {
  const app = await render(createElement(Layout))
  await vi.waitFor(async () => {
    await act(async () => new Promise<void>((resolve) => setTimeout(resolve, 5)))
    expect(textOf(app)).toContain(NOTE)
  })
  return () => textOf(app)
}

const NOTE = 'O professor de apoio citou o PEI na conversa.'

/** A diary with something in every table. */
async function fill() {
  let last = 0
  const { profiles, goals, supports, reviews, entries, drafts } = createRepositories(connection, {
    newId: () => `id-${++last}`,
    now: () => new Date('2026-03-10T15:00:00.000Z'),
  })
  const { id } = await profiles.create({ nickname: 'Léo', grade: 8, region: 'br' })
  await goals.create(id, { text: 'Pedir uma pausa' })
  const support = await supports.create(id, { text: 'Tempo extra' })
  await reviews.answer(support.id, '2026-03-04', 'partly')
  await entries.create(id, { type: 'full_day', date: '2026-03-02' })
  await entries.create(id, { type: 'short_day', date: '2026-03-03', hoursOut: 1.5 })
  await entries.create(id, { type: 'stay_home', date: '2026-03-04' })
  await entries.create(id, { type: 'incident', date: '2026-03-05', role: 'principal' })
  await entries.create(id, { type: 'worked', date: '2026-03-06', supportId: support.id })
  const chat = await entries.create(id, {
    type: 'chat',
    date: '2026-03-06',
    note: NOTE,
    role: 'teacher',
    channel: 'whatsapp',
    waiting: true,
  })
  await entries.edit(chat.id, { repliedOn: '2026-03-07' })
  await drafts.save(id, { ...newDraft('incident', '2026-03-10'), note: 'O sinal' })
}

/** Every row of every table, including tables still to come. */
async function snapshot() {
  const tables = await connection.getAllAsync<{ name: string }>(
    "SELECT name FROM sqlite_schema WHERE type = 'table' AND name NOT LIKE 'sqlite_%'",
    [],
  )
  const rows = tables.map(async ({ name }) => [
    name,
    await connection.getAllAsync<Record<string, unknown>>(`SELECT rowid, * FROM ${name}`, []),
  ])
  return Object.fromEntries(await Promise.all(rows)) as Record<string, Record<string, unknown>[]>
}

beforeEach(async () => {
  connection = testConnection()
  await migrate(connection)
  await fill()
  device.database = connection
  device.Screens = Screens
  mounted.mockClear()
})
afterEach(unmountAll)

it('changes the terms of the open screens at once, without mounting again', async () => {
  const screen = await open()
  expect(screen()).toContain('apoios do PEI')
  expect(screen()).toContain('8º ano')

  await act(async () => switchTo(FAKE_REGION))

  expect(screen()).toContain('apoios do XYZ')
  expect(screen()).not.toContain('apoios do PEI')
  expect(screen()).toContain('Etapa 8')
  expect(mounted).toHaveBeenCalledOnce()
})

it('only changes the region code in the profile: no entry, version or draft is changed', async () => {
  const screen = await open()
  const before = await snapshot()
  expect(Object.values(before).every((rows) => rows.length > 0)).toBe(true)
  expect(before.entry).toHaveLength(6)

  await act(async () => switchTo(FAKE_REGION))

  const { profile, ...rest } = before
  expect(await snapshot()).toEqual({ ...rest, profile: [{ ...profile![0], region: 'test' }] })
  // What the family wrote stays as it was, even with a word from the other place.
  expect(screen()).toContain(NOTE)
})
