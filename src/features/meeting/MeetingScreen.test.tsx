import { act, useEffect } from 'react'
import type { TestInstance } from 'test-renderer'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { openCalls } from '../../../tests/helpers/datetimepicker'
import { widthOf, measure } from '../../../tests/helpers/measure'
import { changeAppState, Platform, fakeSystem } from '../../../tests/helpers/react-native'
import {
  find,
  styleOf,
  optionsOf,
  render,
  textOf,
  press,
  findAll,
} from '../../../tests/helpers/render'
import type { Connection } from '@/data/database/connection'
import { testConnection } from '@/data/database/test-connection'
import { migrate } from '@/data/database/migrate'
import { createRepositories, type Repositories } from '@/data/repositories'
import { instantOf } from '@/domain/date'
import { PAGE } from '@/domain/summary-page'
import type { NewEntry } from '@/domain/entry'
import { RegionProvider } from '@/features/region/RegionProvider'
import { pageHtml } from './pageHtml'
import { MeetingScreen } from './MeetingScreen'

// The screen on top of a real SQLite. The navigation and the system calendar are fake.
const app = vi.hoisted(() => ({
  navigate: () => {},
  focus: undefined as undefined | (() => void),
  repositories: undefined as unknown,
  profile: { id: '', nickname: 'Léo', grade: 8 },
}))
vi.mock('expo-router', async () => ({
  Stack: (await import('../../../tests/helpers/expo-router-stack')).stackParts,
  useRouter: () => app,
  usePreventRemove: () => {},
  useFocusEffect: (effect: () => void) => {
    app.focus = effect
    useEffect(effect, [effect])
  },
}))
const sharePdf = vi.hoisted(() => vi.fn())
const setStringAsync = vi.hoisted(() => vi.fn())
vi.mock('./pdf', () => ({ sharePdf }))
vi.mock('expo-clipboard', () => ({ setStringAsync }))
vi.mock('@/features/database/useRepositories', () => ({ useRepositories: () => app.repositories }))
vi.mock('@/features/profile/ProfileGate', () => ({ useProfile: () => app.profile }))

let connection: Connection
let repositories: Repositories

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 21, 15) })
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
  app.profile = { id, nickname: 'Léo', grade: 8 }
  app.repositories = repositories
  openCalls.length = 0
  sharePdf.mockReset().mockResolvedValue(undefined)
  setStringAsync.mockReset().mockResolvedValue(true)
  Object.assign(fakeSystem, {
    fontScale: 1,
    width: 390,
    announcements: [],
    alerts: [],
    focuses: [],
  })
  Platform.OS = 'ios'
})
afterEach(() => vi.useRealTimers())

// The test database answers on another turn of the event loop.
const wait = () => act(async () => new Promise<void>((resolve) => setTimeout(resolve, 20)))
async function open() {
  const screen = await render(
    <RegionProvider>
      <MeetingScreen />
    </RegionProvider>,
  )
  await wait()
  return screen
}

const create = (next: NewEntry) => repositories.entries.create(app.profile.id, next)
const createExamples = async () => {
  await create({ type: 'worked', date: '2026-12-18', note: 'O roteiro ajudou.' })
  await create({ type: 'incident', date: '2026-12-10', note: 'O sinal tocou.' })
  await create({ type: 'incident', date: '2026-10-05', note: 'Sala trocada.' })
  await create({ type: 'incident', date: '2025-11-03', note: 'Do ano passado.' })
  await create({ type: 'full_day', date: '2026-12-16' })
  await repositories.goals.create(app.profile.id, { text: 'Participar em grupo', criterion: null })
}

const pressOn = (screen: TestInstance, name: string) => press(screen, 'Pressable', name)
const hasButton = (screen: TestInstance, name: string) =>
  findAll(screen, 'Pressable').some(
    (node) => (node.props.accessibilityLabel ?? textOf(node)) === name,
  )
/** The page is the only place where the text does not follow the system size. */
const lines = (screen: TestInstance) =>
  findAll(screen, 'Text').filter((node) => node.props.allowFontScaling === false)
const page = (screen: TestInstance) => lines(screen).map(textOf).join('\n')
const paper = (screen: TestInstance) =>
  findAll(screen, 'View').find(
    (node) => styleOf(node).overflow === 'hidden' && !!styleOf(node).height,
  )!
const selectPeriod = async (screen: TestInstance, current: string, next: string) => {
  await pressOn(screen, `${current}. Período`)
  await press(findAll(screen, 'Modal')[0]!, 'Pressable', next)
}
const write = (screen: TestInstance, text: string) =>
  act(async () =>
    (findAll(screen, 'TextInput')[0]!.props.onChangeText as (value: string) => void)(text),
  )
const edit = async (screen: TestInstance, item: string, text: string) => {
  await pressOn(screen, `Editar: ${item}`)
  await write(screen, text)
  await pressOn(screen, 'Usar no resumo')
}

/** Everything in the database, from every table. */
async function wholeDiary() {
  const tables = await connection.getAllAsync<{ name: string }>(
    "SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name",
    [],
  )
  const rowsOf = tables.map(async ({ name }) => [
    name,
    await connection.getAllAsync(`SELECT * FROM "${name}" ORDER BY rowid`, []),
  ])
  return Promise.all(rowsOf)
}

describe('the preview', () => {
  it('opens with the last 4 weeks, all the sections and what worked first', async () => {
    await createExamples()
    const screen = await open()
    expect(page(screen)).toContain('Léo · 8º ano · 24/11/2026 a 21/12/2026')
    expect(page(screen)).toContain('18/12 · O roteiro ajudou.')
    expect(page(screen)).toContain('Como vamos saber que esta meta foi alcançada?')
    expect(page(screen)).not.toContain('Sala trocada.')
    expect(textOf(lines(screen).find((node) => textOf(node).includes('funcionou'))!)).toBe(
      'O que funcionou',
    )
    expect(textOf(screen)).toContain('Tudo coube em uma página.')
    expect(fakeSystem.announcements).toEqual([])
  })

  it('with nothing in the diary, still shows the page and no item to adjust', async () => {
    const screen = await open()
    expect(page(screen)).toContain('Ainda não há exemplos registrados neste período.')
    expect(textOf(screen)).not.toContain('Itens do resumo')
  })

  it('changes at once with the period, without reading the database again, and announces it', async () => {
    await createExamples()
    const screen = await open()
    const list = vi.spyOn(repositories.entries, 'list')
    await selectPeriod(screen, 'Últimas 4 semanas', 'Últimas 12 semanas')
    expect(page(screen)).toContain('29/09/2026 a 21/12/2026')
    expect(page(screen)).toContain('05/10 · Sala trocada.')
    await selectPeriod(screen, 'Últimas 12 semanas', 'Este ano, desde janeiro')
    expect(page(screen)).toContain('01/01/2026 a 21/12/2026')
    expect(list).not.toHaveBeenCalled()
    expect(fakeSystem.announcements).toEqual([
      '29/09/2026 a 21/12/2026. Tudo coube em uma página.',
      '01/01/2026 a 21/12/2026. Tudo coube em uma página.',
    ])
  })

  it('accepts custom dates, without letting the start pass the end nor the end pass today', async () => {
    Platform.OS = 'android'
    await createExamples()
    const screen = await open()
    await selectPeriod(screen, 'Últimas 4 semanas', 'Escolher as datas')
    expect(page(screen)).toContain('24/11/2026 a 21/12/2026')

    await pressOn(screen, 'De terça-feira, 24 de novembro')
    expect(openCalls[0]!.maximumDate).toEqual(instantOf('2026-12-21'))
    await act(async () => openCalls[0]!.onValueChange(null, instantOf('2025-11-01')))
    await pressOn(screen, 'Até segunda-feira, 21 de dezembro')
    expect(openCalls[1]!.minimumDate).toEqual(instantOf('2025-11-01'))
    expect(openCalls[1]!.maximumDate).toEqual(instantOf('2026-12-21'))
    await act(async () => openCalls[1]!.onValueChange(null, instantOf('2025-11-30')))

    expect(page(screen)).toContain('01/11/2025 a 30/11/2025')
    expect(page(screen)).toContain('03/11 · Do ano passado.')
    expect(page(screen)).not.toContain('O sinal tocou.')
  })

  it('changes at once with the sections, and the first one cannot be turned off', async () => {
    await createExamples()
    const screen = await open()
    await pressOn(screen, 'Todas as seções. O que incluir')
    const options = optionsOf(findAll(screen, 'Modal')[0]!)
    expect(options.map(textOf)).toEqual([
      'Dias na escola',
      'Incidentes',
      'Conversas com a escola',
      'Apoios',
      'Metas e perguntas',
    ])
    await pressOn(screen, 'Incidentes')
    expect(page(screen)).not.toContain('O sinal tocou.')
    expect(page(screen)).not.toContain('Incidentes')
    for (const other of options.map(textOf).filter((name) => name !== 'Incidentes'))
      await pressOn(screen, other)
    expect(page(screen)).toContain('O que funcionou')
    expect(page(screen)).not.toContain('Metas e perguntas')
    await pressOn(screen, 'Incidentes')
    expect(page(screen)).toContain('O sinal tocou.')
    find(screen, 'Pressable', '2 de 6 seções. O que incluir')
  })

  it('follows the diary when the person comes back to the tab or to the app', async () => {
    const screen = await open()
    await create({ type: 'worked', date: '2026-12-20', note: 'A pausa ajudou.' })
    await act(async () => app.focus!())
    await wait()
    expect(page(screen)).toContain('20/12 · A pausa ajudou.')

    vi.setSystemTime(new Date(2026, 11, 22, 8))
    await act(async () => changeAppState('active'))
    await wait()
    expect(page(screen)).toContain('25/11/2026 a 22/12/2026')
  })

  it('if it cannot load, says so, shows no page and allows a retry', async () => {
    await createExamples()
    vi.spyOn(repositories.goals, 'list').mockRejectedValueOnce(new Error('unreadable'))
    const screen = await open()
    expect(textOf(screen)).toContain('Não foi possível montar o resumo agora. Nada foi apagado.')
    expect(lines(screen)).toEqual([])
    await pressOn(screen, 'Tentar de novo')
    await wait()
    expect(page(screen)).toContain('O roteiro ajudou.')
    expect(textOf(screen)).not.toContain('Não foi possível')
  })
})

describe('the page', () => {
  const NOTE = 'Texto de exemplo com ação e pausa. '.repeat(12)
  const fill = async (count = 60) => {
    for (let i = 0; i < count; i++)
      await create({ type: 'incident', date: '2026-12-10', note: `Fato ${i}. ${NOTE}` })
  }

  it.each([
    [320, 1, false],
    [390, 1, false],
    [390, 2, false],
    [390, 2, true],
    [1024, 1, false],
  ])(
    'at %i with text scale %i (enlarged: %s), fits one A4 and cuts no line',
    async (width, fontScale, enlarge) => {
      Object.assign(fakeSystem, { width, fontScale })
      await fill()
      const screen = await open()
      if (enlarge) await pressOn(screen, 'Ampliar a folha')
      const a4 = paper(screen)
      const boxOf = measure(a4, {
        width: styleOf(a4).width as number,
        height: styleOf(a4).height as number,
      })
      const { right, bottom } = boxOf(a4)
      expect(bottom / right).toBeCloseTo(PAGE.height / PAGE.width, 2)
      if (!enlarge) expect(right).toBeLessThanOrEqual(width)
      const margin = (PAGE.margin * right) / PAGE.width

      const boxes = lines(screen).map((node) => ({ node, ...boxOf(node) }))
      expect(boxes.length).toBeGreaterThan(30)
      let previous = 0
      for (const { node, left, top, bottom: end } of boxes) {
        expect(left + widthOf(textOf(node), node), textOf(node)).toBeLessThanOrEqual(
          right - margin + 1,
        )
        // Yoga rounds each box to a whole point.
        expect(end).toBeLessThanOrEqual(bottom - margin + 2)
        // The bullet and its text start together. Other than that, each line comes below the
        // previous one.
        expect(top).toBeGreaterThanOrEqual(previous - 1)
        previous = top
      }
    },
  )

  it.each([
    ['ios', 17],
    ['android', 16],
  ] as const)(
    'when enlarged, the text has the same size as in the app, on %s',
    async (os, body) => {
      Platform.OS = os
      fakeSystem.fontScale = 2
      await createExamples()
      const screen = await open()
      const size = () =>
        styleOf(lines(screen).find((node) => textOf(node).includes('O roteiro ajudou.'))!).fontSize
      expect(size()).toBeLessThan(11)
      await pressOn(screen, 'Ampliar a folha')
      expect(size()).toBeCloseTo(body * 2)
      await pressOn(screen, 'Ver a folha inteira')
      expect(size()).toBeLessThan(11)
    },
  )

  it('the screen reader reads each section at once', async () => {
    await createExamples()
    const labels = findAll(paper(await open()), 'View')
      .filter((node) => node.props.accessible)
      .map((node) => node.props.accessibilityLabel)
    expect(labels).toContain('O que funcionou. 18/12 · O roteiro ajudou.')
    expect(labels).toHaveLength(8)
  })

  it('says how many items were omitted and shows all of them in the full text', async () => {
    await fill()
    const screen = await open()
    const onPage = lines(screen).filter((node) => /Fato \d+\./.test(textOf(node))).length
    const omitted = 60 - onPage
    expect(omitted).toBeGreaterThan(20)
    expect(textOf(screen)).toMatch(
      new RegExp(`${omitted} itens ficaram fora desta página.*O texto completo traz tudo`),
    )

    await pressOn(screen, 'Ver o texto completo')
    const text = textOf(findAll(screen, 'Modal')[0]!)
    for (let i = 0; i < 60; i++) expect(text).toContain(`Fato ${i}. ${NOTE.trim()}`)
  })
})

describe('share as PDF', () => {
  /** The text that the PDF draws, in order. */
  const fromPdf = () => {
    const html = pageHtml(sharePdf.mock.lastCall![0])
    return [...html.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map(([, text]) => text)
  }
  const fromPreview = (screen: TestInstance) => lines(screen).map(textOf)

  it('warns that it has no password and includes the lines of the preview, with the changes and without the hidden item', async () => {
    await createExamples()
    const screen = await open()
    expect(textOf(screen)).toContain('Ele não tem senha')
    await pressOn(screen, 'Ver os itens: Incidentes')
    await edit(screen, '10/12 · O sinal tocou.', '10/12 · O sinal assustou.')
    await pressOn(screen, 'Ver os itens: O que funcionou')
    await pressOn(screen, 'Esconder: 18/12 · O roteiro ajudou.')

    await pressOn(screen, 'Compartilhar em PDF')
    expect(fromPdf()).toEqual(fromPreview(screen))
    expect(fromPdf()).toContain('10/12 · O sinal assustou.')
    expect(fromPdf().join()).not.toContain('O roteiro ajudou.')
    // The recipient sees the file name: it does not include the nickname.
    expect(sharePdf.mock.lastCall![1]).toBe('resumo-da-reuniao-2026-12-21.pdf')
  })

  it('from the header, first says that there is no password and asks to read it again', async () => {
    await createExamples()
    const screen = await open()
    await pressOn(screen, 'Compartilhar')
    expect(sharePdf).not.toHaveBeenCalled()
    const sheet = findAll(screen, 'Modal')[0]!
    expect(textOf(sheet)).toContain('Ele não tem senha')
    expect(textOf(sheet)).toContain('Antes de mandar, releia o texto')
    await pressOn(sheet, 'Compartilhar em PDF')
    expect(fromPdf()).toEqual(fromPreview(screen))
  })

  it('without a summary, the header has nothing to share', async () => {
    vi.spyOn(repositories.goals, 'list').mockRejectedValueOnce(new Error('unreadable'))
    expect(hasButton(await open(), 'Compartilhar')).toBe(false)
  })

  it('with too many entries, the PDF is still equal to the preview, with the notice', async () => {
    for (let i = 0; i < 60; i++)
      await create({ type: 'incident', date: '2026-12-10', note: `Fato ${i}. `.repeat(30) })
    const screen = await open()
    await pressOn(screen, 'Compartilhar em PDF')
    expect(fromPdf()).toEqual(fromPreview(screen))
    expect(fromPdf().join()).toContain('ficaram fora desta página')
  })

  it('while preparing, does not accept another press; if it fails, says so and allows a retry', async () => {
    const screen = await open()
    let fail!: (error: Error) => void
    sharePdf.mockReturnValueOnce(new Promise((_, reject) => (fail = reject)))
    await pressOn(screen, 'Compartilhar em PDF')
    await pressOn(screen, 'Preparando o PDF…')
    expect(sharePdf).toHaveBeenCalledTimes(1)

    await act(async () => fail(new Error('no space')))
    expect(textOf(screen)).toContain('Não foi possível preparar ou compartilhar o PDF agora.')
    await pressOn(screen, 'Compartilhar em PDF')
    expect(sharePdf).toHaveBeenCalledTimes(2)
    expect(textOf(screen)).not.toContain('Não foi possível preparar')
  })
})

describe('copy the full text', () => {
  it('copies all the items, even those that did not fit, and confirms', async () => {
    for (let i = 0; i < 60; i++)
      await create({ type: 'incident', date: '2026-12-10', note: `Fato ${i}.` })
    const screen = await open()
    await pressOn(screen, 'Ver o texto completo')
    expect(setStringAsync).not.toHaveBeenCalled()
    await pressOn(screen, 'Copiar o texto')
    const [text, options] = setStringAsync.mock.lastCall!
    for (let i = 0; i < 60; i++) expect(text).toContain(`• 10/12 · Fato ${i}.\n`)
    expect(text).toMatch(
      /^Reunião escolar · .*\nLéo · 8º ano · 24\/11\/2026 a 21\/12\/2026\n\nO que funcionou\n/,
    )
    expect(options).toEqual({ android: { isSensitive: true }, ios: { localOnly: true } })
    expect(hasButton(screen, 'Texto copiado')).toBe(true)
    expect(fakeSystem.announcements).toContain('Texto copiado')
  })

  it('if it cannot copy, says so and does not say that it copied', async () => {
    setStringAsync.mockRejectedValue(new Error('denied'))
    const screen = await open()
    await pressOn(screen, 'Ver o texto completo')
    await pressOn(screen, 'Copiar o texto')
    expect(textOf(screen)).toContain('Não foi possível copiar agora.')
    expect(hasButton(screen, 'Copiar o texto')).toBe(true)
  })
})

describe('the adjustments of an item', () => {
  const BELL = '10/12 · O sinal tocou.'

  it('hiding and editing change the page and the text, and nothing in the diary', async () => {
    await createExamples()
    const before = await wholeDiary()
    const screen = await open()

    await pressOn(screen, 'Ver os itens: Incidentes')
    await edit(screen, BELL, '10/12 · O sinal assustou.')
    expect(page(screen)).toContain('10/12 · O sinal assustou.')
    expect(page(screen)).not.toContain('O sinal tocou.')

    await pressOn(screen, 'Ver os itens: O que funcionou')
    await pressOn(screen, 'Esconder: 18/12 · O roteiro ajudou.')
    expect(page(screen)).not.toContain('O roteiro ajudou.')
    expect(page(screen)).toContain('Nenhum exemplo incluído neste resumo.')
    expect(textOf(screen)).toContain('1 item que você escondeu não entra na folha nem no texto.')

    await pressOn(screen, 'Ver o texto completo')
    const text = textOf(findAll(screen, 'Modal')[0]!)
    expect(text).toContain('O sinal assustou.')
    expect(text).not.toContain('O roteiro ajudou.')

    await wait()
    expect(await wholeDiary()).toEqual(before)
    // Another screen opened later starts from the original.
    expect(page(await open())).toContain('O sinal tocou.')
  })

  it('both can be reverted', async () => {
    await createExamples()
    const screen = await open()
    await pressOn(screen, 'Ver os itens: Incidentes')
    await edit(screen, BELL, 'Outro texto')
    await pressOn(screen, 'Voltar ao original: Outro texto')
    expect(page(screen)).toContain(BELL)
    await pressOn(screen, `Esconder: ${BELL}`)
    expect(page(screen)).not.toContain('Incidentes')
    await pressOn(screen, `Mostrar de novo: ${BELL}`)
    expect(page(screen)).toContain(BELL)
  })

  it('the edit is dropped if the entry changes in the diary, and the screen asks the person to check', async () => {
    await createExamples()
    const screen = await open()
    await pressOn(screen, 'Ver os itens: Incidentes')
    await edit(screen, BELL, 'Outro texto')

    const [entry] = await repositories.entries.list(app.profile.id, { type: 'incident' })
    await repositories.entries.edit(entry!.id, { note: 'O alarme tocou.' })
    await act(async () => app.focus!())
    await wait()
    expect(page(screen)).toContain('10/12 · O alarme tocou.')
    expect(textOf(screen)).toContain('Em 1 item, a sua mudança saiu')
    await pressOn(screen, 'Já conferi: 10/12 · O alarme tocou.')
    expect(textOf(screen)).not.toContain('a sua mudança saiu')
  })

  it('if the day changes with the edit open, the old count does not go to the page', async () => {
    await create({ type: 'full_day', date: '2026-11-24' })
    await create({ type: 'full_day', date: '2026-12-16' })
    const screen = await open()
    await pressOn(screen, 'Ver os itens: Dias na escola')
    await pressOn(screen, 'Editar: 2 dias completos')
    await write(screen, 'Ficou dois dias inteiros')

    vi.setSystemTime(new Date(2026, 11, 22, 8))
    await act(async () => changeAppState('active'))
    await wait()
    await pressOn(screen, 'Usar no resumo')
    expect(page(screen)).toContain('1 dia completo')
    expect(page(screen)).not.toContain('Ficou dois dias inteiros')
    expect(textOf(screen)).toContain('Em 1 item, a sua mudança saiu')
  })

  it('the edited count is dropped in another period, even with the same number, and comes back with it', async () => {
    await create({ type: 'full_day', date: '2026-12-10' })
    await create({ type: 'full_day', date: '2026-12-16' })
    const screen = await open()
    await pressOn(screen, 'Ver os itens: Dias na escola')
    await edit(screen, '2 dias completos', 'Só 2 dias completos em 4 semanas')
    expect(page(screen)).toContain('Só 2 dias completos em 4 semanas')

    await selectPeriod(screen, 'Últimas 4 semanas', 'Últimas 12 semanas')
    expect(page(screen)).toContain('2 dias completos')
    expect(page(screen)).not.toContain('em 4 semanas')
    expect(textOf(screen)).toContain('Em 1 item, a sua mudança saiu')

    await selectPeriod(screen, 'Últimas 12 semanas', 'Últimas 4 semanas')
    expect(page(screen)).toContain('Só 2 dias completos em 4 semanas')
    expect(textOf(screen)).not.toContain('a sua mudança saiu')
  })

  it('the edit stays when the period starts to show the year', async () => {
    Platform.OS = 'android'
    await createExamples()
    const screen = await open()
    await pressOn(screen, 'Ver os itens: Incidentes')
    await edit(screen, BELL, 'Outro texto')
    await selectPeriod(screen, 'Últimas 4 semanas', 'Escolher as datas')
    await pressOn(screen, 'De terça-feira, 24 de novembro')
    await act(async () => openCalls[0]!.onValueChange(null, instantOf('2025-11-01')))
    expect(page(screen)).toContain('03/11/2025 · Do ano passado.')
    expect(page(screen)).toContain('Outro texto')
  })

  it('without text, says what is missing; closing with a change asks first', async () => {
    await createExamples()
    const screen = await open()
    await pressOn(screen, 'Ver os itens: Incidentes')
    await edit(screen, BELL, '  ')
    expect(textOf(screen)).toContain('Escreva uma frase. Para tirar o item')
    expect(fakeSystem.focuses).toEqual(['Como este item aparece no resumo'])
    await pressOn(screen, 'Fechar')
    expect(findAll(screen, 'Modal')).toHaveLength(1)
    const leave = fakeSystem.alerts[0]!.buttons.find(({ text }) => text === 'Sair sem guardar')
    await act(async () => leave!.onPress!())
    expect(findAll(screen, 'Modal')).toEqual([])
    expect(page(screen)).toContain(BELL)
  })

  it('shows ten items at a time and marks those that were omitted from the page', async () => {
    for (let i = 0; i < 60; i++)
      await create({ type: 'incident', date: '2026-12-10', note: `Fato ${i}.` })
    const screen = await open()
    const count = () =>
      findAll(screen, 'Pressable').filter((node) => textOf(node) === 'Esconder').length
    await pressOn(screen, 'Ver os itens: Incidentes')
    expect(count()).toBe(10)
    expect(textOf(screen)).not.toContain('Só no texto completo')
    for (let i = 0; i < 5; i++) await pressOn(screen, 'Ver mais itens: Incidentes')
    expect(count()).toBe(60)
    expect(hasButton(screen, 'Ver mais itens: Incidentes')).toBe(false)
    expect(textOf(screen)).toContain('Só no texto completo')
    await pressOn(screen, 'Recolher os itens: Incidentes')
    expect(count()).toBe(0)
  })
})
