import { act, useEffect } from 'react'
import type { TestInstance } from 'test-renderer'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { contrast } from '../../../tests/helpers/contrast'
import { openCalls } from '../../../tests/helpers/datetimepicker'
import { ancestors, isVeil, backgroundOf } from '../../../tests/helpers/background'
import { changeAppState, Platform, fakeSystem } from '../../../tests/helpers/react-native'
import { find, styleOf, render, textOf, press, findAll } from '../../../tests/helpers/render'
import { testConnection } from '@/data/database/test-connection'
import { migrate } from '@/data/database/migrate'
import { createRepositories, type Repositories } from '@/data/repositories'
import type { NewEntry } from '@/domain/entry'
import { RegionProvider } from '@/features/region/RegionProvider'
import { DiaryScreen } from './DiaryScreen'
import { EntryScreen } from './EntryScreen'

// The screens on top of a real SQLite. The navigation and the system calendar are fake.
const app = vi.hoisted(() => ({
  navigate: vi.fn(),
  setParams: vi.fn(),
  id: '',
  focus: undefined as undefined | (() => void),
  repositories: undefined as unknown,
  profile: { id: '', nickname: 'Léo' },
}))
vi.mock('expo-router', async () => ({
  Stack: (await import('../../../tests/helpers/expo-router-stack')).stackParts,
  useRouter: () => app,
  useLocalSearchParams: () => ({ id: app.id }),
  useFocusEffect: (effect: () => void) => {
    app.focus = effect
    useEffect(effect, [effect])
  },
}))
vi.mock('@/features/database/useRepositories', () => ({ useRepositories: () => app.repositories }))
vi.mock('@/features/profile/ProfileGate', () => ({ useProfile: () => app.profile }))

let repositories: Repositories

beforeEach(async () => {
  vi.clearAllMocks()
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 25, 15) })
  const connection = testConnection()
  await migrate(connection)
  let lastId = 0
  repositories = createRepositories(connection, {
    newId: () => `id-${++lastId}`,
    now: () => new Date(),
  })
  const { id } = await repositories.profiles.create({
    nickname: 'Léo',
    grade: 8,
    region: 'br',
  })
  app.profile = { id, nickname: 'Léo' }
  app.repositories = repositories
  openCalls.length = 0
  Object.assign(fakeSystem, { scheme: 'light', fontScale: 1, width: 390, announcements: [] })
  Platform.OS = 'ios'
})
afterEach(() => vi.useRealTimers())

// The test database answers on another turn of the event loop.
const wait = () => act(async () => new Promise<void>((resolve) => setTimeout(resolve, 20)))

async function open(ScreenComponent: () => React.ReactNode) {
  const screen = await render(
    <RegionProvider>
      <ScreenComponent />
    </RegionProvider>,
  )
  await wait()
  return screen
}
const openDiary = () => open(DiaryScreen)
const openEntry = (id: string) => {
  app.id = id
  return open(EntryScreen)
}
const pressOn = async (screen: TestInstance, name: string) => {
  await press(screen, 'Pressable', name)
  await wait()
}
const create = (next: NewEntry) => repositories.entries.create(app.profile.id, next)
const createExamples = async () => ({
  old: await create({ type: 'chat', date: '2025-11-02', note: 'Combinado.' }),
  incident: await create({ type: 'incident', date: '2026-12-10', note: 'O sinal tocou.' }),
  pending: await create({
    type: 'chat',
    date: '2026-12-10',
    note: 'Pedi a ata.',
    waiting: true,
  }),
  worked: await create({ type: 'worked', date: '2026-12-24', note: 'O roteiro ajudou.' }),
})

const has = (screen: TestInstance, text: string) =>
  findAll(screen, 'Text').some((node) => textOf(node) === text)
const hasButton = (screen: TestInstance, name: string) =>
  findAll(screen, 'Pressable').some((node) => textOf(node) === name)
const NOTES = ['O roteiro ajudou.', 'Pedi a ata.', 'O sinal tocou.', 'Combinado.']
/** The notes on the screen, in list order. */
const notes = (screen: TestInstance) =>
  findAll(screen, 'Text')
    .map(textOf)
    .filter((text) => NOTES.includes(text))
const selectType = async (screen: TestInstance, current: string, next: string) => {
  await pressOn(screen, `${current}. Tipo de registro`)
  await press(findAll(screen, 'Modal')[0]!, 'Pressable', next)
  await wait()
}

describe('the list', () => {
  it('goes from the newest to the oldest, with one title per day', async () => {
    await createExamples()
    const screen = await openDiary()
    expect(notes(screen)).toEqual(NOTES)
    const titles = findAll(screen, 'Header', 'Text').filter(
      (node) => node.props.accessibilityRole === 'header',
    )
    expect(titles.map(textOf)).toEqual([
      'Diário',
      'Quinta-feira, 24 de dezembro',
      'Quinta-feira, 10 de dezembro',
      'Domingo, 2 de novembro de 2025',
    ])
  })

  it('is virtualized, with no other scroll around it that would force it to mount everything', async () => {
    await createExamples()
    const [list] = findAll(await openDiary(), 'SectionList')
    expect(ancestors(list!).map(({ type }) => type)).not.toContain('ScrollView')
  })

  it('opens the details of the pressed entry', async () => {
    const { incident } = await createExamples()
    const screen = await openDiary()
    await pressOn(screen, 'IncidenteO sinal tocou.')
    expect(app.navigate).toHaveBeenCalledExactlyOnceWith({
      pathname: '/entry/[id]',
      params: { id: incident.id },
    })
  })

  it('when empty, invites the family to start with what helped, without mentioning filters', async () => {
    const screen = await openDiary()
    expect(has(screen, 'Nenhum registro ainda')).toBe(true)
    expect(hasButton(screen, 'Limpar filtros')).toBe(false)
    await pressOn(screen, 'Novo registro')
    expect(app.navigate).toHaveBeenCalledExactlyOnceWith('/new-entry')
  })

  it('if it cannot load, says so instead of looking empty, and allows a retry', async () => {
    await createExamples()
    vi.spyOn(repositories.entries, 'list').mockRejectedValueOnce(new Error('unreadable'))
    const screen = await openDiary()
    expect(has(screen, 'Não foi possível abrir o diário agora. Nada foi apagado.')).toBe(true)
    expect(has(screen, 'Nenhum registro ainda')).toBe(false)
    await pressOn(screen, 'Tentar de novo')
    expect(notes(screen)).toEqual(NOTES)
  })
})

describe('the filters', () => {
  it('open from the header, which says when one is on', async () => {
    await createExamples()
    const screen = await openDiary()
    const button = (name: string) => find(screen, 'Pressable', name).props
    expect(button('Filtrar registros').selected).toBe(false)
    await pressOn(screen, 'Filtrar registros')
    await press(findAll(screen, 'Modal')[0]!, 'Pressable', 'Incidente')
    await wait()
    expect(notes(screen)).toEqual(['O sinal tocou.'])
    expect(button('Filtrar registros, filtro ligado').selected).toBe(true)
    await pressOn(screen, 'Limpar filtros')
    expect(button('Filtrar registros').selected).toBe(false)
  })

  it('work together and clear with one press', async () => {
    await createExamples()
    const screen = await openDiary()

    await selectType(screen, 'Todos os tipos', 'Conversa com a escola')
    expect(notes(screen)).toEqual(['Pedi a ata.', 'Combinado.'])
    expect(has(screen, 'Conversa com a escola: 2 registros')).toBe(true)

    await pressOn(screen, 'Aguardando resposta')
    expect(notes(screen)).toEqual(['Pedi a ata.'])
    expect(fakeSystem.announcements).toEqual([
      'Conversa com a escola: 2 registros',
      'Conversa com a escola, aguardando resposta: 1 registro',
    ])

    // The second filter does not release the first: an incident never waits for a reply.
    await selectType(screen, 'Conversa com a escola', 'Incidente')
    expect(notes(screen)).toEqual([])
    expect(has(screen, 'Incidente, aguardando resposta: nenhum registro')).toBe(true)

    await pressOn(screen, 'Limpar filtros')
    expect(notes(screen)).toEqual(NOTES)
    expect(hasButton(screen, 'Limpar filtros')).toBe(false)
    find(screen, 'Pressable', 'Todos os tipos. Tipo de registro')
  })

  it('each filter with no results has its own text', async () => {
    await create({ type: 'worked', date: '2026-12-24' })
    const screen = await openDiary()
    await pressOn(screen, 'Aguardando resposta')
    expect(has(screen, 'Nenhuma conversa aguardando resposta')).toBe(true)
    await pressOn(screen, 'Limpar filtros')
    await selectType(screen, 'Todos os tipos', 'Incidente')
    expect(has(screen, 'Incidente: nenhum registro')).toBe(true)
    expect(hasButton(screen, 'Novo registro')).toBe(false)
  })

  it('with no waiting chat, does not suggest another type to someone who already selected Conversa', async () => {
    await create({ type: 'chat', date: '2026-12-24' })
    const screen = await openDiary()
    await pressOn(screen, 'Aguardando resposta')
    await selectType(screen, 'Todos os tipos', 'Conversa com a escola')
    expect(has(screen, 'Nenhuma conversa aguardando resposta')).toBe(true)
    expect(textOf(screen)).not.toContain('Escolha outro tipo')
  })

  it('changing the type is announced even when the count does not change', async () => {
    await createExamples()
    const screen = await openDiary()
    await selectType(screen, 'Todos os tipos', 'Incidente')
    await selectType(screen, 'Incidente', 'Algo que funcionou')
    await selectType(screen, 'Algo que funcionou', 'Dia completo')
    await selectType(screen, 'Dia completo', 'Dia encurtado')
    expect(fakeSystem.announcements).toEqual([
      'Incidente: 1 registro',
      'Algo que funcionou: 1 registro',
      'Dia completo: nenhum registro',
      'Dia encurtado: nenhum registro',
    ])
  })

  it('a slow load does not show the previous filter', async () => {
    await createExamples()
    const screen = await openDiary()
    const list = repositories.entries.list
    let release!: () => void
    vi.spyOn(repositories.entries, 'list').mockImplementationOnce(async (...request) => {
      await new Promise<void>((resolve) => (release = resolve))
      return list(...request)
    })
    await pressOn(screen, 'Aguardando resposta')
    await pressOn(screen, 'Limpar filtros')
    await act(async () => release())
    await wait()
    expect(notes(screen)).toEqual(NOTES)
  })
})

it('a replied chat leaves the waiting list and stays in the diary', async () => {
  const { pending } = await createExamples()
  const diary = await openDiary()
  await pressOn(diary, 'Aguardando resposta')
  expect(notes(diary)).toEqual(['Pedi a ata.'])
  const back = app.focus!

  await pressOn(await openEntry(pending.id), 'Marcar como respondida')
  await act(async () => back())
  await wait()
  expect(has(diary, 'Nenhuma conversa aguardando resposta')).toBe(true)

  await pressOn(diary, 'Limpar filtros')
  expect(notes(diary)).toEqual(NOTES)
})

describe('the details', () => {
  // The header has one line and cuts the rest. In the content, the name can wrap.
  it.each([
    ['full_day', 'Dia completo'],
    ['short_day', 'Dia encurtado'],
    ['stay_home', 'Pedido para ficar em casa'],
    ['incident', 'Incidente'],
    ['chat', 'Conversa com a escola'],
    ['worked', 'Algo que funcionou'],
  ] as const)('the type %s is in the content, and not only in the header', async (type, name) => {
    const { id } = await create({ type, date: '2026-12-10' })
    const screen = await openEntry(id)
    expect(findAll(screen, 'Header').map(textOf)).toEqual(['Registro'])
    expect(find(screen, 'Text', name).props.accessibilityRole).toBe('header')
  })

  it('shows everything that was given, and only that', async () => {
    const short = await create({
      type: 'short_day',
      date: '2026-12-10',
      hoursOut: 1.5,
      role: 'principal',
    })
    const screen = await openEntry(short.id)
    const text = textOf(screen)
    expect(text).toContain('Dia encurtado')
    expect(text).toContain('DataQuinta-feira, 10 de dezembro')
    expect(text).toContain('Horas fora da escola1,5')
    expect(text).toContain('Quem participou?Direção')
    expect(text).not.toContain('Observação')
    expect(text).not.toContain('Respondida em')
    expect(hasButton(screen, 'Marcar como respondida')).toBe(false)
  })

  it('shows the whole note and the support, even when archived', async () => {
    const support = await repositories.supports.create(app.profile.id, { text: 'Roteiro visual' })
    await repositories.supports.archive(support.id)
    const note = 'Leu a rotina com calma. '.repeat(20).trim()
    const { id } = await create({
      type: 'worked',
      date: '2026-12-10',
      supportId: support.id,
      note,
    })
    const screen = await openEntry(id)
    expect(textOf(screen)).toContain('Qual apoio ajudou?Roteiro visual')
    expect(has(screen, note)).toBe(true)
  })

  it('the address of an entry that does not exist explains itself, without offering anything', async () => {
    const screen = await openEntry('nenhum')
    expect(has(screen, 'Este registro não está no diário.')).toBe(true)
  })

  it('if it cannot load, says so and allows a retry', async () => {
    const { incident } = await createExamples()
    vi.spyOn(repositories.entries, 'byId').mockRejectedValueOnce(new Error('unreadable'))
    const screen = await openEntry(incident.id)
    expect(has(screen, 'Não foi possível abrir o registro agora. Nada foi apagado.')).toBe(true)
    await pressOn(screen, 'Tentar de novo')
    expect(has(screen, 'O sinal tocou.')).toBe(true)
  })
})

describe('mark as replied', () => {
  it('saves today with one press and can be undone', async () => {
    const { pending } = await createExamples()
    const screen = await openEntry(pending.id)
    await pressOn(screen, 'Marcar como respondida')
    expect(await repositories.entries.byId(pending.id)).toEqual({
      ...pending,
      waiting: false,
      repliedOn: '2026-12-25',
    })
    expect(textOf(screen)).toContain('Respondida emSexta-feira, 25 de dezembro')
    expect(has(screen, 'Aguardando resposta')).toBe(false)
    expect(fakeSystem.announcements).toEqual(['Conversa respondida. Ela continua no diário.'])

    await pressOn(screen, 'Desfazer')
    expect(await repositories.entries.byId(pending.id)).toEqual(pending)
    expect(hasButton(screen, 'Marcar como respondida')).toBe(true)
    expect(hasButton(screen, 'Desfazer')).toBe(false)
  })

  // `Screen` already leaves it free here, and not inside the tabs.
  it('on iPhone, the notice does not leave the bottom margin twice', async () => {
    const { pending } = await createExamples()
    const screen = await openEntry(pending.id)
    await pressOn(screen, 'Marcar como respondida')
    expect(findAll(screen, 'SafeAreaView')[0]!.props.edges).toContain('bottom')
    const footer = ancestors(find(screen, 'Pressable', 'Desfazer')).find(
      ({ type }) => type === 'ScrollView',
    )
    expect(styleOf(footer!).marginBottom).toBeUndefined()
  })

  it('accepts another day, from the day of the chat to today', async () => {
    Platform.OS = 'android'
    const { pending } = await createExamples()
    const screen = await openEntry(pending.id)
    await pressOn(screen, 'Sexta-feira, 25 de dezembro')
    const { minimumDate, maximumDate, onValueChange } = openCalls[0]!
    expect(minimumDate!.toDateString()).toBe(new Date(2026, 11, 10).toDateString())
    expect(maximumDate.toDateString()).toBe(new Date(2026, 11, 25).toDateString())
    await act(async () => onValueChange(null, new Date(2026, 11, 14)))
    await pressOn(screen, 'Marcar como respondida')
    expect(await repositories.entries.byId(pending.id)).toMatchObject({
      repliedOn: '2026-12-14',
    })
  })

  it('when coming back to the app on the next day, the reply day is the new one', async () => {
    const { pending } = await createExamples()
    const screen = await openEntry(pending.id)
    vi.setSystemTime(new Date(2026, 11, 26, 8))
    await act(async () => changeAppState('active'))
    find(screen, 'Pressable', 'Sábado, 26 de dezembro')
  })

  it('two quick presses create only one version', async () => {
    const { pending } = await createExamples()
    const screen = await openEntry(pending.id)
    const mark = find(screen, 'Pressable', 'Marcar como respondida').props.onPress as () => void
    await act(async () => {
      mark()
      mark()
    })
    await wait()
    expect(await repositories.entries.versions(pending.id)).toHaveLength(1)
  })

  it('if it cannot save, says so and the chat keeps waiting', async () => {
    const { pending } = await createExamples()
    const screen = await openEntry(pending.id)
    vi.spyOn(repositories.entries, 'edit').mockRejectedValueOnce(new Error('full'))
    await pressOn(screen, 'Marcar como respondida')
    expect(textOf(screen)).toContain('Não foi possível marcar agora.')
    expect(has(screen, 'Aguardando resposta')).toBe(true)
    await pressOn(screen, 'Marcar como respondida')
    expect(textOf(screen)).not.toContain('Não foi possível marcar agora.')
    expect(await repositories.entries.byId(pending.id)).toMatchObject({
      repliedOn: '2026-12-25',
    })
  })
})

describe.each(['light', 'dark'] as const)('%s mode', (scheme) => {
  it.each([false, true])('AA contrast and touch targets, pressed: %s', async (pressed) => {
    fakeSystem.scheme = scheme
    const { pending } = await createExamples()
    const diary = await openDiary()
    await pressOn(diary, 'Aguardando resposta')
    const details = await openEntry(pending.id)
    for (const screen of [diary, details]) {
      for (const text of findAll(screen, 'Text')) {
        const color = styleOf(text).color as string
        expect(contrast(color, backgroundOf(text, pressed)), textOf(text)).toBeGreaterThanOrEqual(
          4.5,
        )
      }
      for (const icon of findAll(screen, 'Svg')) {
        const color = icon.props.stroke as string
        expect(contrast(color, backgroundOf(icon, pressed)), 'icon').toBeGreaterThanOrEqual(3)
      }
      for (const target of findAll(screen, 'Pressable').filter((node) => !isVeil(node))) {
        expect(styleOf(target).minHeight, textOf(target)).toBeGreaterThanOrEqual(48)
      }
    }
  })
})
