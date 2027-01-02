import { act, useEffect } from 'react'
import type { TestInstance } from 'test-renderer'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { changeAppState, Platform, fakeSystem } from '../../../tests/helpers/react-native'
import { measure } from '../../../tests/helpers/measure'
import { find, isChecked, render, textOf, press, findAll } from '../../../tests/helpers/render'
import type { Connection } from '@/data/database/connection'
import { testConnection } from '@/data/database/test-connection'
import { migrate } from '@/data/database/migrate'
import { createRepositories, type Repositories } from '@/data/repositories'
import { RegionProvider } from '@/features/region/RegionProvider'
import { WeeklyReviewScreen } from './WeeklyReviewScreen'

// The screen on top of a real SQLite. Only the navigation is fake.
const app = vi.hoisted(() => ({
  repositories: undefined as unknown,
  profile: { id: '', nickname: 'Léo' },
}))
vi.mock('expo-router', async () => ({
  Stack: (await import('../../../tests/helpers/expo-router-stack')).stackParts,
  useRouter: () => ({}),
  useFocusEffect: (effect: () => () => void) => useEffect(effect, [effect]),
}))
vi.mock('@/features/database/useRepositories', () => ({ useRepositories: () => app.repositories }))
vi.mock('@/features/profile/ProfileGate', () => ({ useProfile: () => app.profile }))

const SAVE_FAILED = 'Não foi possível guardar agora. Tente de novo.'
const THIS_WEEK = '28 de dezembro de 2026 a 3 de janeiro de 2027'
let connection: Connection
let repositories: Repositories
let extraTime: string
let pause: string

beforeEach(async () => {
  // A Friday, in a week that began in the previous year.
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2027, 0, 1, 15) })
  connection = testConnection()
  await migrate(connection)
  let lastId = 0
  repositories = createRepositories(connection, {
    newId: () => `id-${++lastId}`,
    now: () => new Date(),
  })
  const profile = { nickname: 'Léo', grade: 8, region: 'br' }
  const { id } = await repositories.profiles.create(profile)
  app.profile = { id, nickname: 'Léo' }
  app.repositories = repositories
  extraTime = (await repositories.supports.create(id, { text: 'Tempo extra' })).id
  pause = (await repositories.supports.create(id, { text: 'Pausa' })).id
  Object.assign(fakeSystem, { announcements: [] })
  Platform.OS = 'ios'
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
})

// The test database answers on another turn of the event loop.
const wait = (ms = 20) => act(async () => new Promise<void>((resolve) => setTimeout(resolve, ms)))

async function open() {
  const screen = await render(
    <RegionProvider>
      <WeeklyReviewScreen />
    </RegionProvider>,
  )
  await wait()
  return screen
}
const button = async (screen: TestInstance, name: string) => {
  await press(screen, 'Pressable', name)
  await wait()
}
const group = (screen: TestInstance, support: string) =>
  findAll(screen, 'View').find(
    (node) =>
      node.props.accessibilityRole === 'radiogroup' && node.props.accessibilityLabel === support,
  )!
const answer = async (screen: TestInstance, support: string, label: string) => {
  await press(group(screen, support), 'Pressable', label)
  await wait()
}
const checked = (screen: TestInstance, support: string) =>
  findAll(group(screen, support), 'Pressable').filter(isChecked).map(textOf)
const saved = () =>
  connection.getAllAsync(
    'SELECT support_id AS id, week, answer FROM weekly_review ORDER BY week, support_id',
    [],
  )
const has = (screen: TestInstance, text: string) =>
  findAll(screen, 'Text').some((node) => textOf(node) === text)
/** The card of one week in the history. */
const card = (screen: TestInstance, period: string) =>
  textOf(find(screen, 'Pressable', `Rever ou corrigir: ${period}`).parent!)

it('lists the active supports and saves each answer with one press, on Monday', async () => {
  const old = await repositories.supports.create(app.profile.id, { text: 'Lugar na frente' })
  await repositories.supports.archive(old.id)
  const screen = await open()
  expect(has(screen, THIS_WEEK)).toBe(true)
  expect(has(screen, 'Esta semana')).toBe(true)
  expect(textOf(screen)).not.toContain('Lugar na frente')
  expect(findAll(group(screen, 'Pausa'), 'Pressable').map(textOf)).toEqual([
    'Sim',
    'Em parte',
    'Não',
    'Não sei',
  ])
  expect(checked(screen, 'Pausa')).toEqual([])

  await answer(screen, 'Tempo extra', 'Em parte')
  await answer(screen, 'Pausa', 'Não sei')
  expect(await saved()).toEqual([
    { id: extraTime, week: '2026-12-28', answer: 'partly' },
    { id: pause, week: '2026-12-28', answer: 'not_sure' },
  ])
  expect(checked(screen, 'Tempo extra')).toEqual(['Em parte'])
  expect(checked(await open(), 'Pausa')).toEqual(['Não sei'])
})

it('another press replaces the answer, and it can be cleared', async () => {
  const screen = await open()
  await answer(screen, 'Pausa', 'Sim')
  await answer(screen, 'Pausa', 'Não')
  expect(checked(screen, 'Pausa')).toEqual(['Não'])
  expect(await saved()).toMatchObject([{ answer: 'no' }])

  await button(screen, 'Tirar resposta: Pausa')
  expect(checked(screen, 'Pausa')).toEqual([])
  expect(await saved()).toEqual([])
})

it('quick presses, without waiting, are all saved', async () => {
  const screen = await open()
  const pressAnswer = (support: string, label: string) =>
    (find(group(screen, support), 'Pressable', label).props.onPress as () => void)()
  await act(async () => {
    pressAnswer('Tempo extra', 'Sim')
    pressAnswer('Pausa', 'Não')
    pressAnswer('Pausa', 'Em parte')
  })
  // These are three writes in a row: on a busy machine, a fixed wait may not be enough.
  await vi.waitFor(
    async () => {
      await wait(0)
      expect(await saved()).toMatchObject([
        { id: extraTime, answer: 'yes' },
        { id: pause, answer: 'partly' },
      ])
      expect(checked(screen, 'Pausa')).toEqual(['Em parte'])
    },
    { timeout: 4000 },
  )
})

it.each([1, 2])(
  'with %s× text, answering does not move the next support from under the finger',
  async (fontScale) => {
    const screen = await open()
    const top = () => {
      const box = measure(screen, { width: 390, height: 844, fontScale })
      return box(group(screen, 'Pausa')).top
    }
    const before = top()
    await answer(screen, 'Tempo extra', 'Sim')
    // With large text, the selected option shrinks by 2 points: its text uses the label style.
    expect(Math.abs(top() - before)).toBeLessThanOrEqual(2)
  },
)

it('goes back and corrects another week, and does not go past the current one', async () => {
  await repositories.reviews.answer(pause, '2026-12-23', 'yes')
  const screen = await open()
  expect(find(screen, 'Pressable', 'Semana seguinte').props.disabled).toBe(true)

  await button(screen, 'Semana anterior')
  expect(has(screen, '21 a 27 de dezembro de 2026')).toBe(true)
  expect(has(screen, 'Esta semana')).toBe(false)
  expect(checked(screen, 'Pausa')).toEqual(['Sim'])
  await answer(screen, 'Pausa', 'Em parte')
  expect(await saved()).toEqual([{ id: pause, week: '2026-12-21', answer: 'partly' }])
  expect(card(screen, '21 a 27 de dezembro de 2026')).toContain('Pausa: Em parte')

  await button(screen, 'Semana seguinte')
  expect(checked(screen, 'Pausa')).toEqual([])
  expect(has(screen, 'Esta semana')).toBe(true)
  // VoiceOver hears every change, and nothing when the screen opens.
  expect(fakeSystem.announcements).toEqual(['21 a 27 de dezembro de 2026', THIS_WEEK])

  await button(screen, 'Semana anterior')
  await button(screen, 'Semana anterior')
  await button(screen, 'Voltar para esta semana')
  expect(has(screen, 'Esta semana')).toBe(true)
})

it('opening a week from the history is also announced in VoiceOver', async () => {
  await repositories.reviews.answer(extraTime, '2026-12-07', 'yes')
  const screen = await open()
  await button(screen, 'Rever ou corrigir: 7 a 13 de dezembro de 2026')
  expect(checked(screen, 'Tempo extra')).toEqual(['Sim'])
  expect(fakeSystem.announcements).toEqual(['7 a 13 de dezembro de 2026'])
  await button(screen, 'Rever ou corrigir: 14 a 20 de dezembro de 2026')
  await button(screen, 'Voltar para esta semana')
  expect(fakeSystem.announcements.slice(1)).toEqual(['14 a 20 de dezembro de 2026', THIS_WEEK])
})

it('the history counts in words, and an empty week appears as not answered', async () => {
  await repositories.reviews.answer(extraTime, '2026-12-07', 'yes')
  await repositories.reviews.answer(pause, '2026-12-23', 'not_sure')
  const screen = await open()
  const weeks = findAll(screen, 'Pressable').flatMap(
    (node) => /^Rever ou corrigir: (.+)/.exec(String(node.props.accessibilityLabel))?.[1] ?? [],
  )
  expect(weeks).toEqual([
    '21 a 27 de dezembro de 2026',
    '14 a 20 de dezembro de 2026',
    '7 a 13 de dezembro de 2026',
  ])
  expect(card(screen, weeks[0]!)).toBe(`${weeks[0]}Pausa: Não seiRever ou corrigir`)
  expect(card(screen, weeks[1]!)).toBe(`${weeks[1]}Não respondidaRever ou corrigir`)

  await button(screen, `Rever ou corrigir: ${weeks[1]}`)
  await answer(screen, 'Pausa', 'Sim')
  expect(card(screen, weeks[1]!)).toContain('Pausa: Sim')
})

it('shows eight weeks at a time', async () => {
  await repositories.reviews.answer(extraTime, '2026-10-05', 'yes')
  const screen = await open()
  const count = () =>
    findAll(screen, 'Pressable').filter((node) => textOf(node) === 'Rever ou corrigir').length
  expect(count()).toBe(8)
  await button(screen, 'Ver semanas mais antigas')
  expect(count()).toBe(12)
  expect(() => find(screen, 'Pressable', 'Ver semanas mais antigas')).toThrow()
})

// Months without answering: this is where pressure or a score would appear.
it('does not pressure, does not add up and does not give a grade', async () => {
  await repositories.reviews.answer(extraTime, '2026-10-05', 'yes')
  await repositories.reviews.answer(pause, '2026-10-05', 'no')
  const text = textOf(await open())
  expect(text).not.toMatch(
    /%|por cento|\d+ de \d+|\d+\/\d+|nota\b|pontu|média|faltam?\b|pendente|atrasad|esquec|cumpri|lembrete/i,
  )
})

it('an archived support stays in the answered week and can only be corrected', async () => {
  await repositories.reviews.answer(pause, '2026-12-23', 'yes')
  await repositories.supports.archive(pause)
  const screen = await open()
  expect(group(screen, 'Pausa')).toBeUndefined()

  await button(screen, 'Semana anterior')
  expect(has(screen, 'Apoio arquivado')).toBe(true)
  expect(() => find(screen, 'Pressable', 'Tirar resposta: Pausa')).toThrow()
  await answer(screen, 'Pausa', 'Em parte')
  expect(await saved()).toMatchObject([{ answer: 'partly' }])
})

it('without supports, explains where they come from', async () => {
  await repositories.supports.archive(extraTime)
  await repositories.supports.archive(pause)
  const screen = await open()
  expect(textOf(screen)).toContain('Nenhum apoio no plano agora.')
  expect(has(screen, 'Semanas anteriores')).toBe(false)
})

it('if it cannot save, says so on the support, does not mark it, and another press tries again', async () => {
  const screen = await open()
  vi.spyOn(repositories.reviews, 'answer').mockRejectedValueOnce(new Error('full'))
  await answer(screen, 'Pausa', 'Sim')
  expect(checked(screen, 'Pausa')).toEqual([])
  expect(textOf(group(screen, 'Pausa').parent!)).toContain(SAVE_FAILED)

  // Answering another support does not hide the failure of this one.
  await answer(screen, 'Tempo extra', 'Sim')
  expect(has(screen, SAVE_FAILED)).toBe(true)
  await answer(screen, 'Pausa', 'Sim')
  expect(has(screen, SAVE_FAILED)).toBe(false)
  expect(checked(screen, 'Pausa')).toEqual(['Sim'])
})

it('with quick presses, the notice goes away if only the first one was not saved', async () => {
  const screen = await open()
  vi.spyOn(repositories.reviews, 'answer').mockRejectedValueOnce(new Error('full'))
  await act(async () => {
    for (const label of ['Sim', 'Não']) {
      const { onPress } = find(group(screen, 'Pausa'), 'Pressable', label).props
      ;(onPress as () => void)()
    }
  })
  await wait()
  expect(checked(screen, 'Pausa')).toEqual(['Não'])
  expect(await saved()).toMatchObject([{ answer: 'no' }])
  expect(has(screen, SAVE_FAILED)).toBe(false)
})

it('if it cannot load, says so instead of looking empty, and allows a retry', async () => {
  vi.spyOn(repositories.reviews, 'list').mockRejectedValueOnce(new Error('unreadable'))
  const screen = await open()
  expect(textOf(screen)).toContain('Não foi possível mostrar as semanas agora.')
  expect(textOf(screen)).not.toContain('Nenhum apoio no plano')
  await button(screen, 'Tentar de novo')
  expect(textOf(screen)).not.toContain('Não foi possível mostrar')
  expect(group(screen, 'Pausa')).toBeDefined()
})

it('when Sunday turns into Monday with the screen open, moves to the new week', async () => {
  // Only the date is fake: the screen timer runs on the real clock.
  vi.setSystemTime(new Date(2027, 0, 3, 23, 59, 59, 800))
  const screen = await open()
  await answer(screen, 'Pausa', 'Sim')
  vi.setSystemTime(new Date(2027, 0, 4))
  await wait(300)
  expect(has(screen, '4 a 10 de janeiro')).toBe(true)
  expect(checked(screen, 'Pausa')).toEqual([])
  expect(card(screen, THIS_WEEK)).toContain('Pausa: Sim')
  await answer(screen, 'Pausa', 'Não')
  expect(await saved()).toMatchObject([{ week: '2026-12-28' }, { week: '2027-01-04' }])
})

it('when coming back to the app in another week, keeps the older week that the person was viewing', async () => {
  const screen = await open()
  await button(screen, 'Semana anterior')
  vi.setSystemTime(new Date(2027, 0, 5, 8))
  await act(async () => changeAppState('active'))
  await wait()
  expect(has(screen, '21 a 27 de dezembro de 2026')).toBe(true)
  await button(screen, 'Voltar para esta semana')
  expect(has(screen, '4 a 10 de janeiro')).toBe(true)
})
