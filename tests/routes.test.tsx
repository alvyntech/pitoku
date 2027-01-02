import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createElement, useEffect } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { RegionProvider } from '@/features/region/RegionProvider'
import { TABS } from '@/features/navigation/tabs'
import { DiaryScreen } from '@/features/diary/DiaryScreen'
import { TodayScreen } from '@/features/today/TodayScreen'
import { PlanScreen } from '@/features/plan/PlanScreen'
import { MeetingScreen } from '@/features/meeting/MeetingScreen'
import { Platform } from './helpers/react-native'
import { nameOf, render, textOf, press, findAll } from './helpers/render'
import NotFound from '../app/+not-found'

const router = vi.hoisted(() => ({ navigate: vi.fn() }))
vi.mock('expo-router', async () => ({
  Stack: (await import('./helpers/expo-router-stack')).stackParts,
  Redirect: ({ href }: { href: string }) => createElement('Redirect', { href }),
  useRouter: () => router,
  useLocalSearchParams: () => ({}),
  useFocusEffect: (effect: () => void) => useEffect(effect, [effect]),
}))

// The tabs read the database. Each one has its own test.
const repositories = vi.hoisted(() => ({
  entries: { list: async () => [] },
  goals: { list: async () => [] },
  supports: { list: async () => [] },
  reviews: { list: async () => [] },
}))
vi.mock('@/features/database/useRepositories', () => ({ useRepositories: () => repositories }))
vi.mock('@/features/profile/ProfileGate', () => ({
  useProfile: () => ({ id: 'p1', nickname: 'Léo', grade: 8 }),
}))

beforeEach(() => vi.clearAllMocks())

const root = fileURLToPath(new URL('..', import.meta.url))
const open = (TestedScreen: () => React.ReactNode) =>
  render(
    <RegionProvider>
      <TestedScreen />
    </RegionProvider>,
  )

const EVERY_TAB = `(${TABS.map(({ name }) => name).join(',')})`
const inTabs = (file: string) => `(tabs)/${file}`

// Each file in app/ becomes an address that a link can open. Voz do jovem, Perfis da família and Preparar
// um e-mail belong to phase 2: a new screen only goes in this list if it is part of v1.
it('the app only has the v1 routes', () => {
  const routes = readdirSync(`${root}app`, { recursive: true, encoding: 'utf8' })
    .filter((file) => file.endsWith('.tsx'))
    .map((file) => file.replaceAll('\\', '/').replace('.tsx', ''))
  expect(routes.sort()).toEqual(
    [
      ...['_layout', '+not-found', '(tabs)/_layout'],
      ...['(today)/index', '(diary)/diary', '(plan)/plan', '(meeting)/meeting'].map(inTabs),
      // These open inside the current tab.
      ...['_layout', 'settings', 'help', 'about', 'licenses'].map((name) =>
        inTabs(`${EVERY_TAB}/${name}`),
      ),
      ...['erase-all', 'weekly-review', 'save-backup', 'new-entry', 'restore-backup'],
      ...['entry/[id]', 'entry/[id]/edit'],
      'components', // Development only.
    ].sort(),
  )
})

it('Expo Router does not create the list of screens in English', () => {
  const { expo } = JSON.parse(readFileSync(`${root}app.json`, 'utf8')) as {
    expo: { plugins: unknown[] }
  }
  expect(expo.plugins).toContainEqual(['expo-router', { sitemap: false }])
})

it('an address that does not exist goes back to the start', async () => {
  const screen = await render(<NotFound />)
  expect(findAll(screen, 'Redirect')[0]?.props.href).toBe('/')
})

describe.each([
  ['Hoje', TodayScreen, []],
  ['Diário', DiaryScreen, ['Filtrar registros']],
  ['Plano escolar', PlanScreen, []],
  ['Reunião', MeetingScreen, ['Compartilhar']],
] as const)('%s', (title, TestedScreen, actions) => {
  it('has its name as the title, and nothing else about the app above the content', async () => {
    const screen = await open(TestedScreen)
    expect(findAll(screen, 'Header').map(textOf)).toEqual([title])
    expect(textOf(screen)).not.toContain('Pitoku')
  })

  it.each(['ios', 'android'] as const)(
    'has Settings and the new entry in the header, always in the same place, on %s',
    async (os) => {
      Platform.OS = os
      const [toolbar] = findAll(await open(TestedScreen), 'Toolbar')
      expect(toolbar!.props.placement).toBe('right')
      const names = findAll(toolbar!, 'Pressable').map(nameOf)
      expect(names).toEqual([...actions, 'Ajustes', 'Registrar'])

      await press(toolbar!, 'Pressable', 'Ajustes')
      expect(router.navigate).toHaveBeenLastCalledWith('/settings')
      await press(toolbar!, 'Pressable', 'Registrar')
      expect(router.navigate).toHaveBeenLastCalledWith('/new-entry')
    },
  )
})

it('the plan has a shortcut to Help', async () => {
  await press(await open(PlanScreen), 'Pressable', 'O que é PEI / PAEE?')
  expect(router.navigate).toHaveBeenCalledExactlyOnceWith('/help')
})
