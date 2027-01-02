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
import { renderizar, textoDe, tocar, todos } from './apoio/renderizar'
import NaoEncontrada from '../app/+not-found'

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
  useFocusEffect: (efeito: () => void) => useEffect(efeito, [efeito]),
}))

// As abas leem o banco. Cada uma tem o próprio teste.
const repositorios = vi.hoisted(() => ({
  entries: { list: async () => [] },
  goals: { list: async () => [] },
  supports: { list: async () => [] },
  reviews: { list: async () => [] },
}))
vi.mock('@/features/database/useRepositories', () => ({ useRepositories: () => repositorios }))
vi.mock('@/features/profile/ProfileGate', () => ({
  useProfile: () => ({ id: 'p1', nickname: 'Léo', grade: 8 }),
}))

beforeEach(() => vi.clearAllMocks())

const raiz = fileURLToPath(new URL('..', import.meta.url))
const abrir = (Tela: () => React.ReactNode) =>
  renderizar(
    <RegionProvider>
      <Tela />
    </RegionProvider>,
  )

// Cada arquivo em app/ vira um endereço que um link abre. Voz do jovem, Perfis da família e Preparar
// um e-mail são da fase 2: uma tela nova só entra nesta lista se for da v1.
it('o app só tem as rotas da v1', () => {
  const rotas = readdirSync(`${raiz}app`, { recursive: true, encoding: 'utf8' })
    .filter((arquivo) => arquivo.endsWith('.tsx'))
    .map((arquivo) => arquivo.replaceAll('\\', '/').replace('.tsx', ''))
  expect(rotas.sort()).toEqual(
    [
      ...['_layout', '+not-found', '(abas)/_layout'],
      ...TABS.map(({ route: rota }) => `(abas)/${rota}`),
      ...['ajuda', 'ajustes', 'apagar-tudo', 'apoios-da-semana', 'guardar-copia'],
      ...['licencas', 'novo-registro', 'sobre', 'trazer-copia'],
      ...['registro/[id]', 'registro/[id]/editar'],
      'componentes', // Só em desenvolvimento.
    ].sort(),
  )
})

it('o Expo Router não cria a lista de telas em inglês', () => {
  const { expo } = JSON.parse(readFileSync(`${raiz}app.json`, 'utf8')) as {
    expo: { plugins: unknown[] }
  }
  expect(expo.plugins).toContainEqual(['expo-router', { sitemap: false }])
})

it('um endereço que não existe volta ao início', async () => {
  const tela = await renderizar(<NaoEncontrada />)
  expect(todos(tela, 'Redirect')[0]?.props.href).toBe('/')
})

it.each([
  ['Hoje', TodayScreen],
  ['Diário', DiaryScreen],
  ['Plano escolar', PlanScreen],
  ['Reunião', MeetingScreen],
])('%s tem o nome como título e abre Ajuda e Ajustes pelo menu', async (titulo, Tela) => {
  const tela = await abrir(Tela)
  const titulos = todos(tela, 'Text').filter((no) => no.props.accessibilityRole === 'header')
  // Depois do nome da tela podem vir os títulos das seções.
  expect(textoDe(titulos[0]!)).toBe(titulo)

  for (const [nome, rota] of [
    ['Ajuda', '/ajuda'],
    ['Ajustes', '/ajustes'],
  ] as const) {
    await tocar(tela, 'Pressable', 'Abrir menu')
    const [menu] = todos(tela, 'Modal')
    expect(todos(menu!, 'Pressable').map(textoDe).filter(Boolean)).toEqual(['Ajuda', 'Ajustes'])
    await tocar(menu!, 'Pressable', nome)
    expect(router.navigate).toHaveBeenLastCalledWith(rota)
    expect(todos(tela, 'Modal')).toEqual([])
  }
})

it.each([
  [true, 'back'],
  [false, 'replace'],
] as const)('o botão de voltar sempre tem para onde ir (há histórico: %s)', async (ha, acao) => {
  router.canGoBack.mockReturnValue(ha)
  await tocar(await abrir(HelpScreen), 'Pressable', 'Voltar')
  expect(router[acao]).toHaveBeenCalledOnce()
})
