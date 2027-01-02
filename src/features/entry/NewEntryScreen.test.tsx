import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { act, useEffect, useState } from 'react'
import type { TestInstance } from 'test-renderer'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { contrast } from '../../../tests/helpers/contrast'
import { openCalls } from '../../../tests/helpers/datetimepicker'
import { backgroundOf } from '../../../tests/helpers/background'
import { Platform, fakeSystem } from '../../../tests/helpers/react-native'
import {
  find,
  styleOf,
  nameOf,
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
import { ENTRY_TYPES, type Entry, type EntryType } from '@/domain/entry'
import { RegionProvider } from '@/features/region/RegionProvider'
import { NewEntryScreen } from './NewEntryScreen'

type Blocker = (options: { repeat: () => void }) => void

// Expo Router sends the screen button, the Android Back button and the iPhone gesture to the same
// place.
const app = vi.hoisted(() => ({
  request: {} as { type?: string; date?: string },
  prevented: false,
  blocker: undefined as Blocker | undefined,
  leave: vi.fn(),
  dismissTo: vi.fn(),
  turnOff: vi.fn(),
  repositories: undefined as unknown,
}))
const tryToLeave = () =>
  act(async () => {
    if (app.prevented) app.blocker?.({ repeat: app.leave })
    else app.leave()
  })
vi.mock('expo-router', async () => ({
  Stack: (await import('../../../tests/helpers/expo-router-stack')).stackParts,
  useLocalSearchParams: () => app.request,
  useRouter: () => ({ back: tryToLeave, dismissTo: app.dismissTo }),
  usePreventRemove: (prevented: boolean, blocker: Blocker) => {
    app.prevented = prevented
    app.blocker = blocker
    return app.turnOff
  },
}))
vi.mock('@/features/database/useRepositories', () => ({ useRepositories: () => app.repositories }))
vi.mock('@/features/profile/ProfileGate', () => ({ useProfile: () => ({ id: 'id-1' }) }))

const TODAY = '2026-12-25'
const NAMES: Record<EntryType, string> = {
  full_day: 'Dia completo',
  short_day: 'Dia encurtado',
  stay_home: 'Ficar em casa',
  incident: 'Incidente',
  chat: 'Conversa',
  worked: 'Funcionou',
}
const NOTE = 'O que aconteceu?'
const REMINDER = 'Use funções, como “direção” ou “colega A”. Evite nomes de outras crianças.'

let folder: string
let connection: Connection
let repositories: Repositories
let lastId = 0

/** Opens the file again without closing the previous connection, as after the system kills the app. */
async function relaunchApp() {
  connection = testConnection(join(folder, 'teste.db'))
  await migrate(connection)
  repositories = createRepositories(connection, {
    newId: () => `id-${++lastId}`,
    now: () => new Date(),
  })
  app.repositories = repositories
}

beforeEach(async () => {
  vi.clearAllMocks()
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 25, 15) })
  folder = mkdtempSync(join(tmpdir(), 'pitoku-'))
  lastId = 0
  await relaunchApp()
  await repositories.profiles.create({ nickname: 'Léo', grade: 8, region: 'br' })
  app.request = {}
  openCalls.length = 0
  Object.assign(fakeSystem, { scheme: 'light', alerts: [], focuses: [], announcements: [] })
  Platform.OS = 'ios'
})
afterEach(() => {
  vi.useRealTimers()
  rmSync(folder, { recursive: true })
})

// The test database answers on another turn of the event loop.
const wait = () => act(async () => new Promise<void>((resolve) => setTimeout(resolve, 25)))

/** Removes the screen from the stack, as Expo Router does after leaving. */
let closeScreen: () => void
function Stack() {
  const [isOpen, setIsOpen] = useState(true)
  useEffect(() => {
    closeScreen = () => setIsOpen(false)
  }, [])
  return isOpen && <NewEntryScreen />
}

async function open(type?: string, date?: string) {
  app.request = { type, date }
  const screen = await render(
    <RegionProvider>
      <Stack />
    </RegionProvider>,
  )
  await wait()
  return screen
}
const pressOn = async (screen: TestInstance, name: string) => {
  await press(screen, 'Pressable', name)
  await wait()
}
const write = async (screen: TestInstance, field: string, text: string) => {
  await act(async () =>
    (find(screen, 'TextInput', field).props.onChangeText as (value: string) => void)(text),
  )
  await wait()
}
const select = async (screen: TestInstance, field: string, option: string, before?: string) => {
  await pressOn(screen, `${before ?? 'Não informado'}. ${field}`)
  await pressOn(findAll(screen, 'Modal')[0]!, option)
  expect(findAll(screen, 'Modal')).toEqual([])
}
const save = (screen: TestInstance) => pressOn(screen, 'Guardar no diário')
const answer = (label: string) =>
  act(async () => {
    const button = fakeSystem.alerts.at(-1)!.buttons.find(({ text }) => text === label)
    if (!button) throw new Error(`No answer “${label}”`)
    button.onPress?.()
  })
const saved = () => repositories.entries.list('id-1')
const draft = () => repositories.drafts.load('id-1')
const fields = (screen: TestInstance) => findAll(screen, 'TextInput').map(nameOf)
const empty = {
  note: null,
  role: null,
  channel: null,
  hoursOut: null,
  waiting: false,
  repliedOn: null,
  supportId: null,
}
const withoutIds = ({ id: _, profileId: __, createdAt: ___, ...data }: Entry) => data

describe.each(ENTRY_TYPES)('%s', (type) => {
  it('is saved in three steps, without filling in anything', async () => {
    const screen = await open() // Step 1: Registrar, in the bar.
    await pressOn(screen, NAMES[type]) // Step 2.
    await save(screen) // Step 3.

    const list = await saved()
    expect(list.map(withoutIds)).toEqual([{ type, date: TODAY, ...empty }])
    expect(app.dismissTo).toHaveBeenCalledExactlyOnceWith({
      pathname: '/',
      params: { saved: list[0]!.id },
    })
    expect(app.prevented).toBe(false)
    expect(fakeSystem.alerts).toEqual([])
  })

  it('shows the reminder not to mention other children', async () => {
    const screen = await open(type)
    const note = findAll(screen, 'TextInput').at(-1)!
    expect(note.props.accessibilityHint).toBe(REMINDER)
    find(screen, 'Text', REMINDER)
  })
})

it('coming from Today, opens with the pressed type and date', async () => {
  const screen = await open('stay_home', '2026-12-23')
  find(screen, 'Text', 'Pedido para ficar em casa')
  await save(screen)
  expect(await saved()).toMatchObject([{ type: 'stay_home', date: '2026-12-23' }])
})

it.each([
  ['suspensao', TODAY],
  ['incident', '2027-01-01'],
  ['incident', '2026-02-30'],
])(
  'an address with type %s and date %s does not break nor save in the future',
  async (type, date) => {
    const screen = await open(type, date)
    if (type === 'suspensao') await pressOn(screen, 'Incidente')
    await save(screen)
    expect(await saved()).toMatchObject([{ type: 'incident', date: TODAY }])
  },
)

describe('the fields of each type', () => {
  it('short day: hours, with a comma, role and note', async () => {
    const screen = await open('short_day')
    expect(fields(screen)).toEqual(['Horas fora da escola', 'Observação'])
    await write(screen, 'Horas fora da escola', '1,5')
    await select(screen, 'Quem participou?', 'Coordenação')
    await write(screen, 'Observação', 'Saiu depois do almoço.')
    await save(screen)
    expect((await saved()).map(withoutIds)).toEqual([
      {
        ...empty,
        type: 'short_day',
        date: TODAY,
        hoursOut: 1.5,
        role: 'coordinator',
        note: 'Saiu depois do almoço.',
      },
    ])
  })

  it('hours that are not a number show an error, move the focus to the field and do not save', async () => {
    const screen = await open('short_day')
    await write(screen, 'Horas fora da escola', '30')
    find(screen, 'Text', 'Escreva um número de 0 a 24, como 1,5.')
    await save(screen)
    find(screen, 'Text', 'Confira as horas fora da escola para guardar.')
    expect(fakeSystem.focuses).toEqual(['Horas fora da escola'])
    expect(await saved()).toEqual([])

    await write(screen, 'Horas fora da escola', '3')
    expect(textOf(screen)).not.toContain('Confira as horas')
    await save(screen)
    expect(await saved()).toMatchObject([{ hoursOut: 3 }])
  })

  it('chat: channel, role and waiting for a reply', async () => {
    const screen = await open('chat')
    expect(fields(screen)).toEqual(['O que vocês conversaram?'])
    await select(screen, 'Meio da conversa', 'WhatsApp')
    await select(screen, 'Quem participou?', 'Professor(a)')
    await pressOn(screen, 'Aguardando resposta')
    await save(screen)
    expect(await saved()).toMatchObject([
      { type: 'chat', channel: 'whatsapp', role: 'teacher', waiting: true },
    ])
    expect(await repositories.entries.list('id-1', { waiting: true })).toHaveLength(1)
  })

  it('who took part is a list of roles, with the names used in the region, and can be left blank again', async () => {
    const screen = await open('incident')
    await pressOn(screen, 'Não informado. Quem participou?')
    const options = optionsOf(screen)
    expect(options.map(textOf)).toEqual([
      'Não informado',
      'Professor(a)',
      'Professor(a) do AEE',
      'Profissional de apoio',
      'Direção',
      'Coordenação',
      'Secretaria',
      'Colega A',
      'Outro',
    ])
    await pressOn(findAll(screen, 'Modal')[0]!, 'Colega A')
    await select(screen, 'Quem participou?', 'Não informado', 'Colega A')
    await save(screen)
    expect(await saved()).toMatchObject([{ role: null }])
  })

  it('worked: offers the supports of the plan, without the archived ones', async () => {
    const { supports } = repositories
    expect(textOf(await open('worked'))).not.toContain('Qual apoio ajudou?')

    const visualSchedule = await supports.create('id-1', { text: 'Roteiro visual' })
    await supports.archive((await supports.create('id-1', { text: 'Tempo extra' })).id)
    const screen = await open('worked')
    await pressOn(screen, 'Não informado. Qual apoio ajudou?')
    expect(textOf(findAll(screen, 'Modal')[0]!)).not.toContain('Tempo extra')
    await pressOn(findAll(screen, 'Modal')[0]!, 'Roteiro visual')
    await save(screen)
    expect(await saved()).toMatchObject([{ type: 'worked', supportId: visualSchedule.id }])
  })

  it('the date can change, up to today', async () => {
    Platform.OS = 'android'
    const screen = await open('incident')
    await pressOn(screen, 'Sexta-feira, 25 de dezembro')
    expect(openCalls[0]!.maximumDate.toDateString()).toBe(new Date(2026, 11, 25).toDateString())
    await act(async () => openCalls[0]!.onValueChange(null, new Date(2026, 11, 22)))
    await save(screen)
    expect(await saved()).toMatchObject([{ date: '2026-12-22' }])
  })

  it('changing the type keeps what was written and saves only the fields of the new type', async () => {
    const screen = await open('chat')
    await select(screen, 'Meio da conversa', 'E-mail')
    await write(screen, 'O que vocês conversaram?', 'A turma fez uma pausa.')
    await pressOn(screen, 'Trocar o tipo')
    await pressOn(screen, 'Incidente')
    expect(find(screen, 'TextInput', NOTE).props.value).toBe('A turma fez uma pausa.')
    await save(screen)
    expect((await saved()).map(withoutIds)).toEqual([
      { ...empty, type: 'incident', date: TODAY, note: 'A turma fez uma pausa.' },
    ])
  })
})

describe('save', () => {
  it('two quick presses save only one entry', async () => {
    const screen = await open('incident')
    const button = find(screen, 'Pressable', 'Guardar no diário')
    await act(async () => {
      ;(button.props.onPress as () => void)()
      ;(button.props.onPress as () => void)()
    })
    await wait()
    expect(await saved()).toHaveLength(1)
    expect(app.dismissTo).toHaveBeenCalledOnce()
  })

  it('the same full day is not saved twice', async () => {
    await repositories.entries.create('id-1', { type: 'full_day', date: TODAY })
    const screen = await open('full_day')
    await save(screen)
    find(screen, 'Text', 'Este dia já está no diário como dia completo.')
    expect(await saved()).toHaveLength(1)
    expect(app.dismissTo).not.toHaveBeenCalled()
  })

  it('if it fails, says so, keeps the text and the draft, and the new attempt saves once', async () => {
    const screen = await open('incident')
    await write(screen, NOTE, 'O sinal tocou.')
    await connection.execAsync(
      "CREATE TRIGGER failure BEFORE INSERT ON entry BEGIN SELECT RAISE(ABORT, 'disco cheio'); END",
    )
    await save(screen)
    expect(textOf(screen)).toContain('Não foi possível guardar agora.')
    expect(find(screen, 'TextInput', NOTE).props.value).toBe('O sinal tocou.')
    expect(await draft()).toMatchObject({ note: 'O sinal tocou.' })
    expect(app.prevented).toBe(true)

    await connection.execAsync('DROP TRIGGER failure')
    await save(screen)
    expect(await saved()).toHaveLength(1)
    expect(await draft()).toBeNull()
  })
})

describe('when the app is forced to close', () => {
  it('the saved entry is still there', async () => {
    const screen = await open('chat')
    await write(screen, 'O que vocês conversaram?', 'Perguntei da prova.')
    await save(screen)
    const before = await saved()

    await relaunchApp()

    expect(before).toHaveLength(1)
    expect(await saved()).toEqual(before)
    // What is already in the diary does not come back as a draft.
    expect(textOf(await open('chat'))).not.toContain('Você já tinha começado')
  })

  it('the draft comes back as it was, even after pressing another type, and can be saved', async () => {
    const screen = await open('short_day', '2026-12-23')
    await write(screen, 'Horas fora da escola', '1,')
    await select(screen, 'Quem participou?', 'Direção')
    await write(screen, 'Observação', 'A escola ligou e ')

    await relaunchApp()

    const other = await open('incident')
    expect(textOf(other)).toContain('Você já tinha começado este registro.')
    find(other, 'Text', 'Dia encurtado')
    find(other, 'Pressable', 'Quarta-feira, 23 de dezembro')
    find(other, 'Pressable', 'Direção. Quem participou?')
    expect(find(other, 'TextInput', 'Horas fora da escola').props.value).toBe('1,')
    expect(find(other, 'TextInput', 'Observação').props.value).toBe('A escola ligou e ')
    expect(app.prevented).toBe(true)

    await save(other)
    expect(await saved()).toMatchObject([
      { type: 'short_day', date: '2026-12-23', hoursOut: 1, note: 'A escola ligou e' },
    ])
    expect(await draft()).toBeNull()
  })

  it('starting another entry asks first and opens the pressed type', async () => {
    await write(await open('chat'), 'O que vocês conversaram?', 'Perguntei')
    await relaunchApp()
    const screen = await open('incident')

    await pressOn(screen, 'Começar outro')
    await answer('Continuar este')
    expect(await draft()).toMatchObject({ note: 'Perguntei' })

    await pressOn(screen, 'Começar outro')
    await answer('Começar outro')
    await wait()
    expect(find(screen, 'TextInput', NOTE).props.value).toBe('')
    expect(textOf(screen)).not.toContain('Você já tinha começado')
    expect(await draft()).toBeNull()
  })

  it('typing fast saves the newest text', async () => {
    const screen = await open('incident')
    for (const text of ['O', 'O s', 'O sinal', 'O sinal tocou']) {
      await act(async () =>
        (find(screen, 'TextInput', NOTE).props.onChangeText as (value: string) => void)(text),
      )
    }
    await wait()
    expect(await draft()).toMatchObject({ note: 'O sinal tocou' })
  })

  it('if the draft cannot be loaded, says so, does not write over it and allows a retry', async () => {
    await write(await open('chat'), 'O que vocês conversaram?', 'Texto longo antigo')
    await relaunchApp()
    const load = vi.spyOn(repositories.drafts, 'load')
    load
      .mockRejectedValueOnce(new Error('unreadable'))
      .mockRejectedValueOnce(new Error('unreadable'))

    const screen = await open('incident')
    for (const attempt of [1, 2]) {
      expect(load).toHaveBeenCalledTimes(attempt)
      find(screen, 'Text', 'Não foi possível abrir o novo registro agora. Nada foi apagado.')
      expect(fields(screen)).toEqual([])
      expect(textOf(screen)).not.toContain('Guardar no diário')
      await pressOn(screen, 'Tentar de novo')
    }

    expect(textOf(screen)).not.toContain('Não foi possível')
    expect(textOf(screen)).toContain('Você já tinha começado este registro.')
    expect(find(screen, 'TextInput', 'O que vocês conversaram?').props.value).toBe(
      'Texto longo antigo',
    )
    expect(await draft()).toMatchObject({ type: 'chat', note: 'Texto longo antigo' })
  })

  it('changing to a type that hides the fields does not remove them from the draft', async () => {
    const screen = await open('short_day')
    await write(screen, 'Horas fora da escola', '1,5')
    await pressOn(screen, 'Trocar o tipo')
    await pressOn(screen, 'Dia completo')
    expect(app.prevented).toBe(false)

    await relaunchApp()

    const other = await open()
    await pressOn(other, 'Trocar o tipo')
    await pressOn(other, 'Dia encurtado')
    expect(find(other, 'TextInput', 'Horas fora da escola').props.value).toBe('1,5')
  })
})

describe('leave', () => {
  it.each(['', '   '])(
    'with nothing written (%j), leaves without asking and without a draft',
    async (text) => {
      const screen = await open('incident')
      await write(screen, NOTE, text)
      await pressOn(screen, 'Fechar')
      expect(app.leave).toHaveBeenCalledOnce()
      expect(fakeSystem.alerts).toEqual([])
      expect(await draft()).toBeNull()
    },
  )

  it.each(['right away', 'after reopening the app'])(
    'with only fields that the type does not show, leaves without asking and without a draft: %s',
    async (when) => {
      let screen = await open('short_day')
      await write(screen, 'Horas fora da escola', '1,5')
      await pressOn(screen, 'Trocar o tipo')
      await pressOn(screen, 'Dia completo')
      expect(await draft()).toMatchObject({ type: 'full_day', hoursOut: '1,5' })
      if (when !== 'right away') {
        await relaunchApp()
        screen = await open()
      }

      await pressOn(screen, 'Fechar')
      await act(async () => closeScreen())
      await wait()

      expect(app.leave).toHaveBeenCalledOnce()
      expect(fakeSystem.alerts).toEqual([])
      expect(await draft()).toBeNull()
    },
  )

  it('if the screen closes without the question, what is visible stays in the draft', async () => {
    await write(await open('incident'), NOTE, 'Exemplo inventado')
    await act(async () => closeScreen())
    await wait()
    expect(await draft()).toMatchObject({ note: 'Exemplo inventado' })
  })

  it('with text, asks before leaving and stays if the person wants to continue', async () => {
    const screen = await open('incident')
    await write(screen, NOTE, 'Exemplo inventado')
    await pressOn(screen, 'Fechar')
    expect(fakeSystem.alerts).toMatchObject([{ title: 'Sair sem guardar?' }])

    await answer('Continuar escrevendo')

    expect(app.leave).not.toHaveBeenCalled()
    expect(app.prevented).toBe(true)
    expect(find(screen, 'TextInput', NOTE).props.value).toBe('Exemplo inventado')
    expect(await draft()).toMatchObject({ note: 'Exemplo inventado' })
  })

  it('with text, leaves when the person confirms, and the draft is removed', async () => {
    const screen = await open('incident')
    await write(screen, NOTE, 'Exemplo inventado')
    await tryToLeave()
    await answer('Sair sem guardar')
    await wait()
    expect(app.leave).toHaveBeenCalledOnce()
    expect(app.prevented).toBe(false)
    expect(await draft()).toBeNull()
  })

  it('after saving, allows leaving without asking', async () => {
    const screen = await open('incident')
    await write(screen, NOTE, 'Exemplo inventado')
    expect(app.prevented).toBe(true)
    await save(screen)
    expect(app.turnOff).toHaveBeenCalledOnce()
    expect(app.prevented).toBe(false)
    expect(app.turnOff.mock.invocationCallOrder[0]).toBeLessThan(
      app.dismissTo.mock.invocationCallOrder[0]!,
    )
    expect(fakeSystem.alerts).toEqual([])
  })
})

it.each(['light', 'dark'] as const)('AA contrast in %s mode', async (scheme) => {
  fakeSystem.scheme = scheme
  await write(await open('short_day'), 'Horas fora da escola', '99')
  const screen = await open()
  await save(screen)
  for (const pressed of [false, true]) {
    for (const text of findAll(screen, 'Text')) {
      const color = styleOf(text).color as string
      expect(contrast(color, backgroundOf(text, pressed)), textOf(text)).toBeGreaterThanOrEqual(4.5)
    }
  }
})
