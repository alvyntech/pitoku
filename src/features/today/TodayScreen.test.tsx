import { act, useEffect } from 'react'
import { View } from 'react-native'
import type { TestInstance } from 'test-renderer'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { contraste } from '../../../tests/helpers/contrast'
import { aberturas } from '../../../tests/helpers/datetimepicker'
import { fundoDe } from '../../../tests/helpers/background'
import { larguraDe, medir } from '../../../tests/helpers/measure'
import { mudarEstadoDoApp, Platform, sistema } from '../../../tests/helpers/react-native'
import { margens } from '../../../tests/helpers/react-native-safe-area-context'
import { achar, estiloDe, renderizar, textoDe, tocar, todos } from '../../../tests/helpers/render'
import type { Connection } from '@/data/database/connection'
import { testConnection } from '@/data/database/test-connection'
import { migrate } from '@/data/database/migrate'
import { createRepositories, type Repositories } from '@/data/repositories'
import type { NewEntry } from '@/domain/entry'
import { RegionProvider } from '@/features/region/RegionProvider'
import { TABS } from '@/features/navigation/tabs'
import { TabBar } from '@/features/navigation/TabBar'
import { TodayScreen } from './TodayScreen'

// A tela sobre um SQLite de verdade. A navegação e o calendário do sistema são de mentira.
const app = vi.hoisted(() => ({
  navigate: vi.fn(),
  setParams: vi.fn(),
  saved: undefined as string | undefined,
  focus: undefined as undefined | (() => () => void),
  repositories: undefined as unknown,
  profile: { id: '', nickname: 'Léo' },
}))
vi.mock('expo-router', () => ({
  useRouter: () => app,
  useLocalSearchParams: () => ({ saved: app.saved }),
  useFocusEffect: (effect: () => () => void) => {
    app.focus = effect
    useEffect(effect, [effect])
  },
}))
vi.mock('@/features/database/useRepositories', () => ({ useRepositories: () => app.repositories }))
vi.mock('@/features/profile/ProfileGate', () => ({ useProfile: () => app.profile }))

let connection: Connection
let repositories: Repositories
const NAMES = [
  'Dia completo',
  'Dia encurtado',
  'Ficar em casa',
  'Incidente',
  'Conversa',
  'Funcionou',
]

beforeEach(async () => {
  vi.clearAllMocks()
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 25, 15) })
  connection = testConnection()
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
  app.saved = undefined
  aberturas.length = 0
  Object.assign(sistema, { modo: 'light', fontScale: 1, largura: 390, anuncios: [] })
  Object.assign(margens, { top: 47, right: 0, bottom: 34, left: 0 })
  Platform.OS = 'ios'
})
afterEach(() => vi.useRealTimers())

// O banco de teste responde em outra volta do laço de eventos.
const wait = () => act(async () => new Promise<void>((resolve) => setTimeout(resolve, 20)))

async function open() {
  const screen = await renderizar(
    <RegionProvider>
      <TodayScreen />
    </RegionProvider>,
  )
  await wait()
  return screen
}
const pressOn = async (screen: TestInstance, name: string) => {
  await tocar(screen, 'Pressable', name)
  await wait()
}
const create = (...newEntries: NewEntry[]) =>
  newEntries.reduce(
    (before, next) =>
      before.then(() => repositories.entries.create(app.profile.id, next)).then(() => undefined),
    Promise.resolve(),
  )
const saved = async () =>
  (await repositories.entries.list(app.profile.id)).map(({ type, date }) => [type, date])
const has = (screen: TestInstance, text: string) =>
  todos(screen, 'Text').some((node) => textoDe(node) === text)
const card = (screen: TestInstance, title: string) =>
  textoDe(todos(screen, 'Text').find((node) => textoDe(node) === title)!.parent!)

describe('full day', () => {
  it('is saved with one press and can be undone', async () => {
    const screen = await open()
    await pressOn(screen, 'Dia completo')
    expect(await saved()).toEqual([['full_day', '2026-12-25']])
    expect(app.navigate).not.toHaveBeenCalled()
    expect(has(screen, 'Dia completo guardado.')).toBe(true)
    expect(card(screen, 'Últimos registros')).toContain('Dia completoHoje')

    await pressOn(screen, 'Desfazer')
    expect(await saved()).toEqual([])
    expect(has(screen, 'Registro desfeito.')).toBe(true)
    expect(has(screen, 'O diário está pronto')).toBe(true)
    expect(() => achar(screen, 'Pressable', 'Desfazer')).toThrow()
    expect(sistema.anuncios).toEqual(['Dia completo guardado.', 'Registro desfeito.'])

    await pressOn(screen, 'Fechar aviso')
    expect(has(screen, 'Registro desfeito.')).toBe(false)
  })

  it('two quick presses save only one entry', async () => {
    const screen = await open()
    const button = achar(screen, 'Pressable', 'Dia completo')
    await act(async () => {
      ;(button.props.onPress as () => void)()
      ;(button.props.onPress as () => void)()
    })
    await wait()
    expect(await saved()).toHaveLength(1)
  })

  it('does not repeat a day that is already in the diary, nor offer to undo what it did not do', async () => {
    await create({ type: 'full_day', date: '2026-12-25' })
    const screen = await open()
    await pressOn(screen, 'Dia completo')
    expect(await saved()).toHaveLength(1)
    expect(has(screen, 'Este dia já está no diário como dia completo.')).toBe(true)
    expect(() => achar(screen, 'Pressable', 'Desfazer')).toThrow()
  })

  it('if it cannot save, says so and the next press tries again', async () => {
    const screen = await open()
    const failure = vi
      .spyOn(repositories.entries, 'create')
      .mockRejectedValueOnce(new Error('full'))
    await pressOn(screen, 'Dia completo')
    expect(has(screen, 'Não foi possível guardar agora. Tente de novo.')).toBe(true)
    expect(has(screen, 'Dia completo guardado.')).toBe(false)

    failure.mockRestore()
    await pressOn(screen, 'Dia completo')
    expect(await saved()).toHaveLength(1)
    expect(has(screen, 'Não foi possível guardar agora. Tente de novo.')).toBe(false)
  })

  it('if it cannot undo, says so and keeps the undo button', async () => {
    const screen = await open()
    await pressOn(screen, 'Dia completo')
    vi.spyOn(repositories.entries, 'remove').mockRejectedValueOnce(new Error('busy'))
    await pressOn(screen, 'Desfazer')
    expect(textoDe(screen)).toContain('Não foi possível desfazer.')
    await pressOn(screen, 'Desfazer')
    expect(await saved()).toEqual([])
  })

  it.each(['fechar o aviso', 'sair da aba'])(
    'the undo error does not stay on the screen after %s',
    async (path) => {
      const screen = await open()
      await pressOn(screen, 'Dia completo')
      vi.spyOn(repositories.entries, 'remove').mockRejectedValueOnce(new Error('busy'))
      await pressOn(screen, 'Desfazer')
      expect(textoDe(screen)).toContain('Não foi possível desfazer.')

      if (path === 'fechar o aviso') await pressOn(screen, 'Fechar aviso')
      else {
        let leave: () => void
        await act(async () => void (leave = app.focus!()))
        await act(async () => leave())
        await wait()
      }
      expect(textoDe(screen)).not.toContain('Não foi possível desfazer.')
      expect(() => achar(screen, 'Pressable', 'Desfazer')).toThrow()
    },
  )
})

it('the other five types open the form with the type and the date, without saving anything', async () => {
  const screen = await open()
  const types = ['short_day', 'stay_home', 'incident', 'chat', 'worked']
  for (const [i, type] of types.entries()) {
    await pressOn(screen, NAMES[i + 1]!)
    expect(app.navigate).toHaveBeenLastCalledWith({
      pathname: '/new-entry',
      params: { type, date: '2026-12-25' },
    })
  }
  expect(await saved()).toEqual([])
})

describe('when coming back from the form', () => {
  it.each([
    ['2026-12-25', 'Registro guardado.'],
    ['2026-12-23', 'Registro de 23 de dez guardado.'],
  ])('confirms the entry of %s and offers to undo', async (date, message) => {
    const { id } = await repositories.entries.create(app.profile.id, {
      type: 'incident',
      date,
    })
    app.saved = id
    const screen = await open()
    expect(has(screen, message)).toBe(true)
    expect(app.setParams).toHaveBeenCalledExactlyOnceWith({ saved: undefined })

    await pressOn(screen, 'Desfazer')
    expect(await saved()).toEqual([])
    expect(has(screen, 'Registro desfeito.')).toBe(true)
  })

  const NOTE = 'Contou o que combinamos na entrada. '.repeat(40).trim()
  async function undoLongNote() {
    const entry = await repositories.entries.create(app.profile.id, {
      type: 'incident',
      date: '2026-12-25',
      note: NOTE,
    })
    app.saved = entry.id
    const screen = await open()
    await pressOn(screen, 'Desfazer')
    expect(await repositories.entries.byId(entry.id)).toBeNull()
    return { screen, entry }
  }

  it('undo does not lose the text: the entry can be restored exactly as it was', async () => {
    const { screen, entry } = await undoLongNote()
    await pressOn(screen, 'Trazer de volta')
    expect(await repositories.entries.byId(entry.id)).toEqual(entry)
    expect(has(screen, 'O registro voltou ao diário.')).toBe(true)
    expect(card(screen, 'Últimos registros')).toContain('Incidente')
    expect(() => achar(screen, 'Pressable', 'Trazer de volta')).toThrow()
  })

  it('if it cannot restore, says so and allows a retry', async () => {
    const { screen, entry } = await undoLongNote()
    vi.spyOn(repositories.entries, 'restore').mockRejectedValueOnce(new Error('full'))
    await pressOn(screen, 'Trazer de volta')
    expect(textoDe(screen)).toContain('Não foi possível trazer o registro de volta.')
    await pressOn(screen, 'Trazer de volta')
    expect(await repositories.entries.byId(entry.id)).toEqual(entry)
    expect(textoDe(screen)).not.toContain('Não foi possível')
  })

  it('closing the notice ends the time limit, and the entry does not come back', async () => {
    const { screen } = await undoLongNote()
    await pressOn(screen, 'Fechar aviso')
    expect(() => achar(screen, 'Pressable', 'Trazer de volta')).toThrow()
    expect(await saved()).toEqual([])
  })

  it('pressing the full day on a day that is already saved shows a notice and does not remove the restore button', async () => {
    await create({ type: 'full_day', date: '2026-12-25' })
    const { screen, entry } = await undoLongNote()
    await pressOn(screen, 'Dia completo')
    expect(has(screen, 'Este dia já está no diário como dia completo.')).toBe(true)
    expect(await saved()).toHaveLength(1)

    await pressOn(screen, 'Trazer de volta')
    expect(await repositories.entries.byId(entry.id)).toEqual(entry)
    expect(has(screen, 'Este dia já está no diário como dia completo.')).toBe(false)
  })

  it('saving another entry ends the time limit: undo now belongs to the new one', async () => {
    const { screen, entry } = await undoLongNote()
    await pressOn(screen, 'Dia completo')
    expect(has(screen, 'Dia completo guardado.')).toBe(true)
    achar(screen, 'Pressable', 'Desfazer')
    expect(() => achar(screen, 'Pressable', 'Trazer de volta')).toThrow()
    expect(await repositories.entries.byId(entry.id)).toBeNull()
  })

  it('an address with an id that does not exist confirms nothing', async () => {
    app.saved = 'nenhum'
    const screen = await open()
    expect(() => achar(screen, 'Pressable', 'Fechar aviso')).toThrow()
  })
})

describe('another date', () => {
  it('on Android, the dialog changes the day of the entry and goes up to today', async () => {
    Platform.OS = 'android'
    const screen = await open()
    await pressOn(screen, 'Sexta-feira, 25 de dezembro')
    expect(aberturas[0]!.maximumDate.toDateString()).toBe(new Date(2026, 11, 25).toDateString())
    await act(async () => aberturas[0]!.onValueChange(null, new Date(2026, 11, 23, 0, 30)))
    achar(screen, 'Pressable', 'Quarta-feira, 23 de dezembro')

    await pressOn(screen, 'Dia completo')
    expect(await saved()).toEqual([['full_day', '2026-12-23']])
    expect(has(screen, 'Dia completo de 23 de dez guardado.')).toBe(true)
    await pressOn(screen, 'Conversa')
    expect(app.navigate.mock.lastCall?.[0]).toMatchObject({ params: { date: '2026-12-23' } })

    await pressOn(screen, 'Voltar para hoje')
    achar(screen, 'Pressable', 'Sexta-feira, 25 de dezembro')
    expect(() => achar(screen, 'Pressable', 'Voltar para hoje')).toThrow()
  })

  it('on iPhone, the date only changes when confirmed', async () => {
    const screen = await open()
    const rotateTo = (day: number) =>
      act(async () =>
        (todos(screen, 'DateTimePicker')[0]!.props.onValueChange as (e: null, d: Date) => void)(
          null,
          new Date(2026, 11, day, 12),
        ),
      )
    await pressOn(screen, 'Sexta-feira, 25 de dezembro')
    await rotateTo(20)
    await pressOn(screen, 'Fechar')
    achar(screen, 'Pressable', 'Sexta-feira, 25 de dezembro')

    await pressOn(screen, 'Sexta-feira, 25 de dezembro')
    await rotateTo(23)
    await pressOn(screen, 'Usar esta data')
    achar(screen, 'Pressable', 'Quarta-feira, 23 de dezembro')
    expect(todos(screen, 'Modal')).toEqual([])
  })

  it('when coming back to the app on the next day, the date is the new day', async () => {
    Platform.OS = 'android'
    const screen = await open()
    await pressOn(screen, 'Sexta-feira, 25 de dezembro')
    await act(async () => aberturas[0]!.onValueChange(null, new Date(2026, 11, 23)))

    await act(async () => mudarEstadoDoApp('active'))
    achar(screen, 'Pressable', 'Quarta-feira, 23 de dezembro')

    vi.setSystemTime(new Date(2026, 11, 26, 8))
    await act(async () => mudarEstadoDoApp('active'))
    await wait()
    achar(screen, 'Pressable', 'Sábado, 26 de dezembro')
  })

  it('with the screen open at midnight, the date moves to the new day', async () => {
    // Só a data é de mentira: o temporizador da tela corre no relógio de verdade.
    vi.setSystemTime(new Date(2026, 11, 25, 23, 59, 59, 800))
    const screen = await open()
    achar(screen, 'Pressable', 'Sexta-feira, 25 de dezembro')

    vi.setSystemTime(new Date(2026, 11, 26))
    await act(async () => new Promise<void>((resolve) => setTimeout(resolve, 300)))
    achar(screen, 'Pressable', 'Sábado, 26 de dezembro')
    await pressOn(screen, 'Dia completo')
    expect(await saved()).toEqual([['full_day', '2026-12-26']])
  })
})

describe('the entries on the screen', () => {
  it('lists what is waiting for a reply and the last three', async () => {
    await create(
      { type: 'chat', date: '2026-11-02', note: 'Pedi a ata.', waiting: true },
      { type: 'chat', date: '2026-12-01', note: 'Combinado.', repliedOn: '2026-12-02' },
      { type: 'incident', date: '2026-12-10', note: 'O sinal tocou na leitura.' },
      { type: 'full_day', date: '2026-12-23' },
      { type: 'worked', date: '2026-12-24', note: 'O roteiro visual ajudou.' },
    )
    const screen = await open()

    const waiting = card(screen, 'Aguardando resposta')
    expect(waiting).toContain('Conversa com a escola2 de novPedi a ata.')
    expect(waiting).not.toContain('Combinado.')
    const recent = card(screen, 'Últimos registros')
    expect(recent).toContain('Algo que funcionouOntemO roteiro visual ajudou.')
    expect(recent).toContain('23 de dez')
    expect(recent).toContain('10 de dez')
    expect(recent).not.toContain('Combinado.')
    expect(has(screen, 'O diário está pronto')).toBe(false)

    await pressOn(screen, 'Ver diário')
    expect(app.navigate).toHaveBeenCalledWith('/diary')
  })

  it('pressing an entry opens its details', async () => {
    const { id } = await repositories.entries.create(app.profile.id, {
      type: 'incident',
      date: '2026-12-24',
    })
    const screen = await open()
    await pressOn(screen, 'IncidenteOntem')
    expect(app.navigate).toHaveBeenCalledExactlyOnceWith({
      pathname: '/entry/[id]',
      params: { id },
    })
  })

  it('on the first day, explains how to start', async () => {
    const screen = await open()
    expect(card(screen, 'O diário está pronto')).toContain('Só a data é obrigatória')
    expect(has(screen, 'Últimos registros')).toBe(false)
    expect(has(screen, 'Aguardando resposta')).toBe(false)
  })

  it('when coming back from another screen, shows what changed and closes the notice', async () => {
    const screen = await open()
    await pressOn(screen, 'Dia completo')
    await create({ type: 'incident', date: '2026-12-25' })
    let leave: () => void
    await act(async () => void (leave = app.focus!()))
    await act(async () => leave())
    await wait()
    expect(card(screen, 'Últimos registros')).toContain('Incidente')
    expect(has(screen, 'Dia completo guardado.')).toBe(false)
  })

  it('if it cannot load, says so instead of looking empty, and allows a retry', async () => {
    await create({ type: 'incident', date: '2026-12-25' })
    vi.spyOn(repositories.entries, 'list').mockRejectedValueOnce(new Error('ilegível'))
    const screen = await open()
    expect(textoDe(screen)).toContain('Não foi possível abrir os registros agora.')
    expect(has(screen, 'O diário está pronto')).toBe(false)
    await pressOn(screen, 'Tentar de novo')
    expect(has(screen, 'Últimos registros')).toBe(true)
    expect(textoDe(screen)).not.toContain('Não foi possível abrir')
  })
})

// O último registro é de meses atrás: é aqui que uma cobrança apareceria.
it('does not show a streak of days nor ask about the days without an entry', async () => {
  await create(
    { type: 'full_day', date: '2026-08-03' },
    { type: 'full_day', date: '2026-08-04' },
    { type: 'chat', date: '2026-08-05', waiting: true },
  )
  const text = textoDe(await open())
  expect(text).not.toMatch(
    /sequência|seguidos|\d+ dias?\b|sem registr|atrasad|não registr|faz tempo/i,
  )
})

describe('layout calculated with Yoga', () => {
  /** A tela inteira, com a barra de abas, e a parte dela que rola. */
  async function openWithBar(width: number, height: number, fontScale = 1) {
    Object.assign(sistema, { largura: width, fontScale })
    const routes = TABS.map(({ route }) => ({ key: route, name: route }))
    const root = await renderizar(
      <RegionProvider>
        <View style={{ flex: 1 }}>
          <TodayScreen />
          <TabBar state={{ index: 0, routes }} emitter={{} as never} navigateToTab={vi.fn()} />
        </View>
      </RegionProvider>,
    )
    await wait()
    const calculate = () => {
      const box = medir(todos(root, 'View')[0]!, { width, height, fontScale })
      const scroll = box(todos(root, 'ScrollView')[0]!)
      const buttons = NAMES.map((name) => box(achar(root, 'Pressable', name)))
      return { scroll, buttons, end: Math.max(...buttons.map(({ base: bottom }) => bottom)), box }
    }
    return { root, calculate }
  }

  it.each([
    ['iPhone, 47 at the top and 34 at the bottom', { top: 47, bottom: 34 }],
    ['Android with three buttons, 24 at the top and 48 at the bottom', { top: 24, bottom: 48 }],
  ])('at 390 × 844, the six types appear without scrolling: %s', async (_name, borders) => {
    Object.assign(margens, borders)
    // O apelido mais longo que o campo aceita, para a pergunta ocupar mais linhas.
    app.profile.nickname = 'Maria Clara Wandaw'
    const { root, calculate } = await openWithBar(390, 844)
    const { scroll, buttons, end } = calculate()
    expect(end).toBeLessThanOrEqual(scroll.base)
    // Três por linha, sem sobrepor nem passar da borda.
    expect(new Set(buttons.map(({ topo: top }) => top)).size).toBe(2)
    for (const { esquerda: left, direita: right, topo: top, base: bottom } of buttons) {
      expect(left).toBeGreaterThanOrEqual(0)
      expect(right).toBeLessThanOrEqual(390)
      expect(Math.min(right - left, bottom - top)).toBeGreaterThanOrEqual(48)
    }

    // O aviso encolhe a área que rola, e mesmo assim os seis continuam à vista.
    await pressOn(root, 'Dia completo')
    const withNotice = calculate()
    expect(withNotice.scroll.base).toBeLessThan(scroll.base)
    expect(withNotice.end).toBeLessThanOrEqual(withNotice.scroll.base)
  })

  it.each([
    ['iPhone, 47 at the top', { top: 47, bottom: 34 }],
    ['iPhone, 59 at the top', { top: 59, bottom: 34 }],
    ['Android with three buttons', { top: 24, bottom: 48 }],
  ])('with another date and the notice, the six types still fit: %s', async (_name, borders) => {
    Object.assign(margens, borders)
    app.profile.nickname = 'Maria Clara Wandaw'
    Platform.OS = 'android'
    const { root, calculate } = await openWithBar(390, 844)
    await pressOn(root, 'Sexta-feira, 25 de dezembro')
    await act(async () => aberturas[0]!.onValueChange(null, new Date(2025, 11, 24)))
    // Com o ano, a mensagem é a mais longa possível.
    await pressOn(root, 'Dia completo')
    expect(has(root, 'Dia completo de 24 de dez de 2025 guardado.')).toBe(true)
    achar(root, 'Pressable', 'Voltar para hoje')
    const { scroll, end } = calculate()
    expect(end).toBeLessThanOrEqual(scroll.base)

    await pressOn(root, 'Desfazer')
    achar(root, 'Pressable', 'Trazer de volta')
    const undone = calculate()
    expect(undone.end).toBeLessThanOrEqual(undone.scroll.base)
  })

  it('the calculation reports when they do not fit', async () => {
    const { calculate } = await openWithBar(390, 480)
    const { scroll, end } = calculate()
    expect(end).toBeGreaterThan(scroll.base)
  })

  it.each([
    [320, 1],
    [390, 1.3],
    [390, 2],
    [390, 3.1],
    [844, 1],
  ])('at %i of width and text scale %f, no word goes past the button', async (width, fontScale) => {
    const { root, calculate } = await openWithBar(width, 844, fontScale)
    const { box } = calculate()
    for (const name of NAMES) {
      const button = achar(root, 'Pressable', name)
      const text = todos(button, 'Text')[0]!
      const longestWord = Math.max(
        ...name.split(' ').map((word) => larguraDe(word, text, fontScale)),
      )
      const { esquerda: left, direita: right } = box(button)
      expect(longestWord + 10, name).toBeLessThanOrEqual(right - left)
    }
  })
})

describe.each(['light', 'dark'] as const)('%s mode', (scheme) => {
  it.each([false, true])('AA contrast, with the buttons pressed: %s', async (pressed) => {
    sistema.modo = scheme
    await create({
      type: 'chat',
      date: '2026-12-24',
      note: 'Exemplo.',
      waiting: true,
    })
    const screen = await open()
    await pressOn(screen, 'Dia completo')
    for (const text of todos(screen, 'Text')) {
      const color = estiloDe(text).color as string
      expect(contraste(color, fundoDe(text, pressed)), textoDe(text)).toBeGreaterThanOrEqual(4.5)
    }
  })
})
