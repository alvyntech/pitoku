import { act, useEffect, type ReactElement } from 'react'
import { View } from 'react-native'
import type { TestInstance } from 'test-renderer'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { Connection } from '@/data/database/connection'
import { testConnection } from '@/data/database/test-connection'
import { migrate } from '@/data/database/migrate'
import { createRepositories } from '@/data/repositories'
import { HelpScreen } from '@/features/help/HelpScreen'
import { SettingsScreen } from '@/features/settings/SettingsScreen'
import { EraseAllScreen } from '@/features/erase/EraseAllScreen'
import { AppearanceProvider } from '@/features/appearance/AppearanceProvider'
import { DatabaseGate } from '@/features/database/DatabaseGate'
import { SaveBackupScreen } from '@/features/backup/SaveBackupScreen'
import { RestoreBackupScreen } from '@/features/backup/RestoreBackupScreen'
import { DiaryScreen } from '@/features/diary/DiaryScreen'
import { EntryScreen } from '@/features/diary/EntryScreen'
import { TodayScreen } from '@/features/today/TodayScreen'
import { RegionProvider } from '@/features/region/RegionProvider'
import { TABS } from '@/features/navigation/tabs'
import { TabBar } from '@/features/navigation/TabBar'
import { ProfileGate } from '@/features/profile/ProfileGate'
import { PlanScreen } from '@/features/plan/PlanScreen'
import { EditEntryScreen } from '@/features/entry/EditEntryScreen'
import { NewEntryScreen } from '@/features/entry/NewEntryScreen'
import { MeetingScreen } from '@/features/meeting/MeetingScreen'
import { WeeklyReviewScreen } from '@/features/weekly-review/WeeklyReviewScreen'
import { AboutScreen } from '@/features/about/AboutScreen'
import { contrast } from './helpers/contrast'
import { ancestors, isVeil, backgroundOf } from './helpers/background'
import { measure } from './helpers/measure'
import { useHeaderHeight } from './helpers/react-navigation'
import { Platform, fakeSystem } from './helpers/react-native'
import { insets } from './helpers/react-native-safe-area-context'
import { find, unmountAll, styleOf, nameOf, render, textOf, press, findAll } from './helpers/render'

// The real screens, with data, checked the way a screen reader and large text find them.
// Does not replace a device: the script is in docs/design/conventions/leitor-de-tela.md.
const device = vi.hoisted(() => ({
  database: undefined as unknown,
  params: {} as Record<string, string>,
  back: vi.fn(),
}))
let lastId = 0
vi.mock('expo-crypto', () => ({ randomUUID: () => `novo-${++lastId}` }))
vi.mock('expo-constants', () => ({ default: { expoConfig: { version: '1.0.0' } } }))
vi.mock('@/data/database/database', () => ({
  openDatabase: async () => ({ type: 'open', database: device.database }),
}))
vi.mock('expo-router', async () => ({
  Stack: (await import('./helpers/expo-router-stack')).stackParts,
  useRouter: () => ({
    back: device.back,
    navigate: () => {},
    setParams: () => {},
    dismissTo: () => {},
  }),
  useLocalSearchParams: () => device.params,
  usePreventRemove: () => {},
  useFocusEffect: (effect: () => () => void) => useEffect(effect, [effect]),
}))

let connection: Connection

async function saveExamples() {
  let id = 0
  const repositories = createRepositories(connection, {
    newId: () => `id-${++id}`,
    now: () => new Date(),
  })
  const { profiles, entries, goals, supports } = repositories
  // The longest nickname the field accepts.
  const profile = (
    await profiles.create({ nickname: 'Maria Clara Wandaw', grade: 8, region: 'br' })
  ).id
  const chat = await entries.create(profile, {
    type: 'chat',
    date: '2026-12-22',
    note: 'Perguntei sobre a prova adaptada.',
    waiting: true,
  })
  await entries.create(profile, {
    type: 'worked',
    date: '2026-12-23',
    note: 'O roteiro visual ajudou.',
  })
  await entries.create(profile, { type: 'short_day', date: '2026-12-23', hoursOut: 1.5 })
  await entries.create(profile, {
    type: 'incident',
    date: '2026-12-24',
    note: 'O sinal tocou na leitura.',
  })
  await goals.create(profile, { text: 'Participar em grupo', criterion: null })
  await goals.create(profile, { text: 'Começar a tarefa', criterion: 'Em 3 de 5 atividades' })
  await supports.create(profile, { text: 'Lugar perto da professora ou do professor' })
  await supports.create(profile, { text: 'Pausa em local tranquilo' })
  device.params = { id: chat.id }
}

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 25, 15) })
  connection = testConnection()
  await migrate(connection)
  device.database = connection
  device.back.mockClear()
  Object.assign(fakeSystem, { scheme: 'light', forcedScheme: 'auto', fontScale: 1, width: 390 })
  Object.assign(insets, { top: 20, right: 0, bottom: 0, left: 0 })
  Platform.OS = 'ios'
})
afterEach(async () => {
  await unmountAll()
  vi.useRealTimers()
})

// The test database answers in a later turn of the event loop.
const wait = () => act(async () => new Promise<void>((resolve) => setTimeout(resolve, 20)))
const pressButton = (name: string) => async (screen: TestInstance) => {
  await press(screen, 'Pressable', name)
  await wait()
}

function InTab({ index, children }: { index: number; children: ReactElement }) {
  const routes = TABS.map(({ route }) => ({ key: route, name: route }))
  return (
    <View style={{ flex: 1 }}>
      {children}
      <TabBar state={{ index, routes }} emitter={{} as never} navigateToTab={() => {}} />
    </View>
  )
}

type Step = (screen: TestInstance) => Promise<void>
type Scenario = [name: string, screen: ReactElement, steps?: Step[]]

const SCENARIOS: Scenario[] = [
  [
    'Today',
    <InTab key="a" index={0}>
      <TodayScreen />
    </InTab>,
  ],
  [
    'Today, with the notice',
    <InTab key="b" index={0}>
      <TodayScreen />
    </InTab>,
    [pressButton('Dia completo')],
  ],
  [
    'Diary',
    <InTab key="c" index={1}>
      <DiaryScreen />
    </InTab>,
  ],
  [
    'Diary, selecting the type',
    <DiaryScreen key="d" />,
    [pressButton('Todos os tipos. Tipo de registro')],
  ],
  [
    'Diary, with a filter on',
    <InTab key="z" index={1}>
      <DiaryScreen />
    </InTab>,
    [pressButton('Aguardando resposta')],
  ],
  [
    'Plan',
    <InTab key="e" index={2}>
      <PlanScreen />
    </InTab>,
  ],
  [
    'Plan, with the notice',
    <InTab key="f" index={2}>
      <PlanScreen />
    </InTab>,
    [pressButton('Arquivar: Participar em grupo')],
  ],
  [
    'Plan, new goal without text',
    <PlanScreen key="g" />,
    [pressButton('Adicionar meta'), pressButton('Guardar meta')],
  ],
  ['Plan, new support', <PlanScreen key="h" />, [pressButton('Adicionar apoio')]],
  [
    'Meeting',
    <InTab key="i" index={3}>
      <MeetingScreen />
    </InTab>,
  ],
  [
    'Meeting, with the items',
    <MeetingScreen key="j" />,
    [pressButton('Ver os itens: O que funcionou')],
  ],
  [
    'Meeting, selecting the sections',
    <MeetingScreen key="k" />,
    [pressButton('Todas as seções. O que incluir')],
  ],
  ['Meeting, sharing from the header', <MeetingScreen key="aa" />, [pressButton('Compartilhar')]],
  ['Meeting, full text', <MeetingScreen key="l" />, [pressButton('Ver o texto completo')]],
  ['Entry', <EntryScreen key="m" />],
  ['Entry, with the notice', <EntryScreen key="n" />, [pressButton('Marcar como respondida')]],
  ['Removed entry', <EntryScreen key="o" />, [pressButton('Apagar registro')]],
  ['New entry, selecting the type', <NewEntryScreen key="p" />],
  ['New entry, form', <NewEntryScreen key="q" />, [pressButton('Conversa')]],
  ['Edit entry', <EditEntryScreen key="r" />],
  ['Weekly review', <WeeklyReviewScreen key="s" />],
  ['Settings', <SettingsScreen key="t" />],
  ['Save backup, without a password', <SaveBackupScreen key="u" />, [pressButton('Criar a cópia')]],
  ['Restore backup', <RestoreBackupScreen key="v" />],
  ['Erase all', <EraseAllScreen key="w" />],
  ['Help', <HelpScreen key="x" />],
  ['About', <AboutScreen key="y" />],
]

const mount = async (screen: ReactElement, steps: Step[] = []) => {
  const root = await render(
    <AppearanceProvider>
      <RegionProvider>
        <DatabaseGate>
          <ProfileGate>{screen}</ProfileGate>
        </DatabaseGate>
      </RegionProvider>
    </AppearanceProvider>,
  )
  await wait()
  await wait()
  for (const step of steps) await step(root)
  return root
}

/** An open sheet covers the screen and traps the screen reader. Without a sheet, the whole screen. */
const inView = (root: TestInstance) => findAll(root, 'Modal')[0] ?? root
const targets = (root: TestInstance) =>
  findAll(inView(root), 'Pressable', 'TextInput').filter((node) => !isVeil(node))
const isTabBar = (node: TestInstance) =>
  node.children.some(
    (child) => typeof child !== 'string' && child.props.accessibilityRole === 'tablist',
  )
/** The sheet of paper in the preview is a drawing of an A4 page, and its text does not follow the system. */
const isOnPaper = (node: TestInstance) => node.props.allowFontScaling === false

const withOnboarding: Scenario[] = [
  ['Onboarding', <TodayScreen key="1" />],
  ['Onboarding, without a nickname', <TodayScreen key="2" />, [pressButton('Abrir diário')]],
  [
    'Onboarding, selecting the grade',
    <TodayScreen key="3" />,
    [pressButton('Escolher o ano escolar')],
  ],
  [
    'Onboarding, restoring the backup',
    <TodayScreen key="4" />,
    [pressButton('Já tenho uma cópia')],
  ],
]
const ALL = [
  ...withOnboarding.map((scenario) => [scenario, false] as const),
  ...SCENARIOS.map((scenario) => [scenario, true] as const),
].map(([[name, screen, steps], withData]) => ({ name, screen, steps, withData }))

describe.each(ALL)('$name', ({ screen, steps, withData }) => {
  const open = async () => {
    if (withData) await saveExamples()
    return mount(screen, steps)
  }

  it.each(['ios', 'android'] as const)(
    'every control has a role and a name of its own, on %s',
    async (os) => {
      Platform.OS = os
      const root = await open()
      const names = targets(root).map((target) => {
        const name = nameOf(target)
        expect(name.trim(), 'control without a name').not.toBe('')
        if (target.type === 'Pressable') expect(target.props.accessibilityRole, name).toBeTruthy()
        // The answers repeat in every support, which names the group.
        const group = ancestors(target).find(
          (node) => node.props.accessibilityRole === 'radiogroup',
        )
        return group ? `${group.props.accessibilityLabel as string}: ${name}` : name
      })
      expect(names.length).toBeGreaterThan(0)
      // Until the native tabs arrive (#85), the header and the bar both have it, and it does the same.
      const inBar = targets(root).find(
        (node) => ancestors(node).some(isTabBar) && nameOf(node) === 'Registrar',
      )
      if (inBar) names.splice(names.lastIndexOf('Registrar'), 1)
      expect(names.filter((name, i) => names.indexOf(name) !== i)).toEqual([])
      expect(
        findAll(inView(root), 'Text', 'Header').some(
          (node) => node.props.accessibilityRole === 'header',
        ),
        'no title',
      ).toBe(true)
    },
  )

  // The largest iPhone text size is 3.571 in React Native. The largest on Android is 2.
  it.each([
    ['ios', 320, 568, 3.571],
    ['ios', 667, 375, 3.571],
    ['ios', 375, 667, 3.571],
    ['android', 360, 640, 2],
  ] as const)('on %s, at %i × %i, with text at %f, nothing is cut', async (...args) => {
    const [os, width, height, fontScale] = args
    Platform.OS = os
    Object.assign(fakeSystem, { width, fontScale })
    const root = await open()
    const start = findAll(root, 'Modal')[0]?.children[0] ?? root.children[0]
    const box = measure(start as TestInstance, { width, height, fontScale })
    const scrolls = findAll(inView(root), 'ScrollView', 'SectionList')
    for (const scroll of scrolls) {
      const { top, bottom } = box(scroll)
      expect(bottom - top, 'the scrolling area is gone').toBeGreaterThanOrEqual(44)
      expect(bottom, 'the scrolling area goes past the screen').toBeLessThanOrEqual(height + 0.5)
    }
    for (const node of [...findAll(inView(root), 'Text'), ...targets(root)]) {
      if (isOnPaper(node)) continue
      const { left, right, bottom } = box(node)
      const name = nameOf(node)
      expect(left, name).toBeGreaterThanOrEqual(-0.5)
      expect(right, name).toBeLessThanOrEqual(width + 0.5)
      const scrollable = ancestors(node).some((item) => scrolls.includes(item))
      if (!scrollable)
        expect(bottom, `${name}: fora da tela, sem como rolar`).toBeLessThanOrEqual(height + 0.5)
      expect(node.props.numberOfLines, name).toBeUndefined()
      expect(node.props.maxFontSizeMultiplier, name).toBeUndefined()
    }
  })

  it.each(['light', 'dark'] as const)('AA contrast in %s mode', async (scheme) => {
    fakeSystem.scheme = scheme
    const root = await open()
    for (const pressed of [false, true]) {
      for (const text of findAll(root, 'Text')) {
        const color = styleOf(text).color as string
        expect(contrast(color, backgroundOf(text, pressed)), textOf(text)).toBeGreaterThanOrEqual(
          4.5,
        )
      }
      for (const icon of findAll(root, 'Svg')) {
        const color = icon.props.stroke as string
        expect(contrast(color, backgroundOf(icon, pressed)), 'icon').toBeGreaterThanOrEqual(3)
      }
    }
  })
})

const INSIDE_TABS = /^(Today|Diary|Plan|Meeting|Settings|Help|About)/

// The system only looks at the first view of each level. Otherwise the title does not shrink.
it.each(SCENARIOS)(
  '%s: the scrolling area is the first view under the header',
  async (...scenario) => {
    const [name, screen, steps] = scenario
    await saveExamples()
    const root = await mount(screen, steps)
    let node = findAll(root, 'SafeAreaView')[0]!
    // Inside the tabs, the bar already takes the space of the system one.
    expect((node.props.edges as string[]).includes('bottom')).toBe(!INSIDE_TABS.test(name))
    while (!['ScrollView', 'SectionList'].includes(node.type)) {
      // Without this, React Native drops a view that draws nothing, and the level changes.
      if (node.type !== 'SafeAreaView') expect(node.props.collapsable).toBe(false)
      node = node.children.find(
        (child) => typeof child !== 'string' && !['Header', 'Toolbar'].includes(child.type),
      ) as TestInstance
    }
    expect(node.props.contentInsetAdjustmentBehavior).toBe('automatic')
  },
)

describe('leaving with the VoiceOver gesture', () => {
  it.each([
    ['a screen over the tabs', <EntryScreen key="1" />],
    ['the form', <NewEntryScreen key="2" />],
  ])('%s goes back as the button does', async (_name, screen) => {
    await saveExamples()
    const root = await mount(screen)
    const [frame] = findAll(root, 'KeyboardAvoidingView')
    // Without this, React Native does not create the view on iPhone, and the gesture reaches no one.
    expect(frame!.props.collapsable).toBe(false)
    await act(async () => (frame!.props.onAccessibilityEscape as () => void)())
    expect(device.back).toHaveBeenCalledOnce()
  })
})

it('on Android, the keyboard does not cover the end of a form: the header counts', async () => {
  await saveExamples()
  Platform.OS = 'android'
  const [frame] = findAll(await mount(<NewEntryScreen />), 'KeyboardAvoidingView')
  expect(frame!.props).toMatchObject({ enabled: true, keyboardVerticalOffset: useHeaderHeight() })
})

it('the date button says what it is for, even without the screen reader hints', async () => {
  await saveExamples()
  const root = await mount(<TodayScreen />)
  const date = find(root, 'Pressable', 'Sexta-feira, 25 de dezembro')
  expect(nameOf(date)).toBe('Sexta-feira, 25 de dezembro. Dia do registro')
})
