import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createElement, useEffect } from 'react'
import { beforeEach, expect, it, vi } from 'vitest'

import { RegionProvider } from '@/features/region/RegionProvider'
import { TABS } from '@/features/navigation/tabs'
import { HelpScreen } from '@/features/help/HelpScreen'
import { DiaryScreen } from '@/features/diary/DiaryScreen'
import { TodayScreen } from '@/features/today/TodayScreen'
import { PlanScreen } from '@/features/plan/PlanScreen'
import { MeetingScreen } from '@/features/meeting/MeetingScreen'
import { render, textOf, press, findAll } from './helpers/render'
import NotFound from '../app/+not-found'

const router = vi.hoisted(() => ({
  canGoBack: vi.fn(),
  back: vi.fn(),
  replace: vi.fn(),
  navigate: vi.fn(),
}))
vi.mock('expo-router', () => ({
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

// Each file in app/ becomes an address that a link can open. Voz do jovem, Perfis da família and Preparar
// um e-mail belong to phase 2: a new screen only goes in this list if it is part of v1.
it('the app only has the v1 routes', () => {
  const routes = readdirSync(`${root}app`, { recursive: true, encoding: 'utf8' })
    .filter((file) => file.endsWith('.tsx'))
    .map((file) => file.replaceAll('\\', '/').replace('.tsx', ''))
  expect(routes.sort()).toEqual(
    [
      ...['_layout', '+not-found', '(tabs)/_layout'],
      ...TABS.map(({ route }) => `(tabs)/${route}`),
      ...['help', 'settings', 'erase-all', 'weekly-review', 'save-backup'],
      ...['licenses', 'new-entry', 'about', 'restore-backup'],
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

it.each([
  ['Hoje', TodayScreen],
  ['Diário', DiaryScreen],
  ['Plano escolar', PlanScreen],
  ['Reunião', MeetingScreen],
])(
  '%s has its name as the title and opens Help and Settings from the menu',
  async (title, TestedScreen) => {
    const screen = await open(TestedScreen)
    const titles = findAll(screen, 'Text').filter(
      (node) => node.props.accessibilityRole === 'header',
    )
    // The section titles may come after the screen name.
    expect(textOf(titles[0]!)).toBe(title)

    for (const [name, route] of [
      ['Ajuda', '/help'],
      ['Ajustes', '/settings'],
    ] as const) {
      await press(screen, 'Pressable', 'Abrir menu')
      const [menu] = findAll(screen, 'Modal')
      expect(findAll(menu!, 'Pressable').map(textOf).filter(Boolean)).toEqual(['Ajuda', 'Ajustes'])
      await press(menu!, 'Pressable', name)
      expect(router.navigate).toHaveBeenLastCalledWith(route)
      expect(findAll(screen, 'Modal')).toEqual([])
    }
  },
)

it.each([
  [true, 'back'],
  [false, 'replace'],
] as const)(
  'the back button always has somewhere to go (has history: %s)',
  async (hasHistory, action) => {
    router.canGoBack.mockReturnValue(hasHistory)
    await press(await open(HelpScreen), 'Pressable', 'Voltar')
    expect(router[action]).toHaveBeenCalledOnce()
  },
)
