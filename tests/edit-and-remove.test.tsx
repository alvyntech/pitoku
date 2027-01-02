import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { act, useEffect, useSyncExternalStore } from 'react'
import type { TestInstance } from 'test-renderer'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { Connection } from '@/data/database/connection'
import { testConnection } from '@/data/database/test-connection'
import { migrate } from '@/data/database/migrate'
import { createRepositories, type Repositories } from '@/data/repositories'
import type { NewEntry } from '@/domain/entry'
import { RegionProvider } from '@/features/region/RegionProvider'
import EntryScreen from '../app/entry/[id]'
import EditEntryScreen from '../app/entry/[id]/edit'
import { contrast } from './helpers/contrast'
import { openCalls } from './helpers/datetimepicker'
import { isVeil, backgroundOf } from './helpers/background'
import { changeAppState, Platform, fakeSystem } from './helpers/react-native'
import { find, styleOf, render, textOf, press, findAll } from './helpers/render'

// The entry and its edit screen, one over the other, with SQLite in a file. The stack is fake.
type Route = { screen: 'entry' | 'edit' | 'outside'; id: string; edited?: string }
type Blocker = (options: { repeat: () => void }) => void

const app = vi.hoisted(() => ({
  route: { screen: 'outside', id: '' } as Route,
  onGo: undefined as undefined | (() => void),
  go(change: Partial<Route>) {
    app.route = { ...app.route, ...change }
    app.onGo?.()
  },
  prevented: false,
  blocker: undefined as Blocker | undefined,
  repositories: undefined as unknown,
}))
const route = () => app.route

vi.mock('expo-router', async () => {
  const router = {
    back() {
      const leave = () => app.go({ screen: route().screen === 'edit' ? 'entry' : 'outside' })
      if (app.prevented) app.blocker?.({ repeat: leave })
      else leave()
    },
    navigate: ({ pathname }: { pathname: string }) => {
      expect(pathname).toBe('/entry/[id]/edit')
      app.go({ screen: 'edit' })
    },
    dismissTo: ({ pathname, params }: { pathname: string; params: object }) => {
      expect(pathname).toBe('/entry/[id]')
      app.go({ screen: 'entry', ...params })
    },
    setParams: (params: object) => app.go(params),
  }
  return {
    Stack: (await import('./helpers/expo-router-stack')).stackParts,
    useRouter: () => router,
    useLocalSearchParams: () => ({ id: route().id, edited: route().edited }),
    useFocusEffect: (effect: () => void | (() => void)) => {
      // Only the entry uses this: in the stack, it loses focus to the edit screen.
      const focused = route().screen === 'entry'
      useEffect(() => (focused ? effect() : undefined), [focused, effect])
    },
    usePreventRemove: (prevented: boolean, blocker: Blocker) => {
      app.prevented = prevented
      app.blocker = blocker
      return () => void (app.prevented = false)
    },
  }
})
vi.mock('@/features/database/useRepositories', () => ({ useRepositories: () => app.repositories }))
vi.mock('@/features/profile/ProfileGate', () => ({ useProfile: () => ({ id: 'id-1' }) }))

const listen = (onGo: () => void) => {
  app.onGo = onGo
  return () => undefined
}
function FakeStack() {
  const { screen } = useSyncExternalStore(listen, route)
  if (screen === 'outside') return null
  return (
    <>
      <EntryScreen />
      {screen === 'edit' && <EditEntryScreen />}
    </>
  )
}

let folder: string
let connection: Connection
let repositories: Repositories
let lastId = 0

/** Commands the database has not answered yet. */
let pending = 0
const counting = (database: Connection): Connection => {
  const count = async <T,>(result: Promise<T>) => {
    pending++
    return result.finally(() => pending--)
  }
  return {
    execAsync: (sql) => count(database.execAsync(sql)),
    runAsync: (sql, values) => count(database.runAsync(sql, values)),
    getFirstAsync: (sql, values) => count(database.getFirstAsync(sql, values)),
    getAllAsync: (sql, values) => count(database.getAllAsync(sql, values)),
  }
}

/** Opens the file again without closing the previous connection, as after the system kills the app. */
async function relaunchApp() {
  connection = counting(testConnection(join(folder, 'test.db')))
  // SQLCipher always turns this on: what leaves a table is overwritten with zeros in the file.
  await connection.execAsync('PRAGMA secure_delete = ON')
  await migrate(connection)
  repositories = createRepositories(connection, {
    newId: () => `id-${++lastId}`,
    now: () => new Date(),
  })
  app.repositories = repositories
}

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 25, 15) })
  folder = mkdtempSync(join(tmpdir(), 'pitoku-'))
  lastId = 0
  await relaunchApp()
  await repositories.profiles.create({ nickname: 'Léo', grade: 8, region: 'br' })
  app.prevented = false
  openCalls.length = 0
  Object.assign(fakeSystem, { scheme: 'light', alerts: [], focuses: [], announcements: [] })
  Platform.OS = 'android'
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
  rmSync(folder, { recursive: true })
})

/** Until the database stays quiet for a few turns of the event loop. */
const wait = () =>
  act(async () => {
    for (let quietTurns = 0; quietTurns < 5; quietTurns = pending ? 0 : quietTurns + 1) {
      await new Promise((resolve) => setImmediate(resolve))
    }
  })
const create = (next: NewEntry) => repositories.entries.create('id-1', next)
const byId = (id: string) => repositories.entries.byId(id)
const versions = (id: string) => repositories.entries.versions(id)

async function open(id: string) {
  app.route = { screen: 'entry', id }
  const screen = await render(
    <RegionProvider>
      <FakeStack />
    </RegionProvider>,
  )
  await wait()
  return screen
}
const pressAndWait = async (screen: TestInstance, name: string) => {
  await press(screen, 'Pressable', name)
  await wait()
}
const hasButton = (screen: TestInstance, name: string) =>
  findAll(screen, 'Pressable').some((node) => textOf(node) === name)
const write = (screen: TestInstance, field: string, text: string) =>
  act(async () =>
    (find(screen, 'TextInput', field).props.onChangeText as (value: string) => void)(text),
  )
const selectDate = async (screen: TestInstance, button: string, day: Date) => {
  await pressAndWait(screen, button)
  await act(async () => openCalls.at(-1)!.onValueChange(null, day))
}
const openEdit = async (id: string) => {
  const screen = await open(id)
  await pressAndWait(screen, 'Editar')
  return screen
}
const save = (screen: TestInstance) => pressAndWait(screen, 'Guardar alterações')

const NOTE = 'O que aconteceu?'
const incident: NewEntry = {
  type: 'incident',
  date: '2026-12-10',
  note: 'O sinal tocou.',
  role: 'principal',
}
const replied: NewEntry = {
  type: 'chat',
  date: '2026-12-10',
  note: 'Pedi a ata.',
  channel: 'email',
  repliedOn: '2026-12-14',
}

describe('editing', () => {
  it('corrects the note and shows how it was before, with the day and the time', async () => {
    const entry = await create(incident)
    const screen = await openEdit(entry.id)
    expect(find(screen, 'TextInput', NOTE).props.value).toBe('O sinal tocou.')
    vi.setSystemTime(new Date(2026, 11, 25, 15, 7))
    await write(screen, NOTE, 'O sinal tocou duas vezes.')
    await save(screen)

    expect(route()).toMatchObject({ screen: 'entry', edited: undefined })
    expect(textOf(screen)).toContain('Registro atualizado.')
    expect(hasButton(screen, 'Desfazer')).toBe(false)
    expect(await byId(entry.id)).toEqual({ ...entry, note: 'O sinal tocou duas vezes.' })
    find(screen, 'Text', 'O sinal tocou duas vezes.')

    expect(textOf(screen)).not.toContain('Como estava até')
    await pressAndWait(screen, 'Ver a versão anterior')
    find(screen, 'Text', 'Como estava até sexta-feira, 25 de dezembro, 15:07')
    find(screen, 'Text', 'O sinal tocou.')
    await pressAndWait(screen, 'Esconder versões anteriores')
    expect(textOf(screen)).not.toContain('Como estava até')
  })

  it('changes any field, also the type, the date and the day of the reply', async () => {
    const { id } = await create(incident)
    const screen = await openEdit(id)
    await selectDate(screen, 'Quinta-feira, 10 de dezembro', new Date(2026, 11, 8))
    await pressAndWait(screen, 'Trocar o tipo')
    await pressAndWait(screen, 'Conversa')
    await pressAndWait(screen, 'Não informado. Meio da conversa')
    await pressAndWait(findAll(screen, 'Modal')[0]!, 'Bilhete')
    await pressAndWait(screen, 'Direção. Quem participou?')
    await pressAndWait(findAll(screen, 'Modal')[0]!, 'Não informado')
    await write(screen, 'O que vocês conversaram?', 'Veio um bilhete.')
    await pressAndWait(screen, 'Respondida')
    await selectDate(screen, 'Sexta-feira, 25 de dezembro', new Date(2026, 11, 9))
    expect(openCalls.at(-1)!.minimumDate!.toDateString()).toBe(new Date(2026, 11, 8).toDateString())
    await save(screen)

    expect(await byId(id)).toMatchObject({
      type: 'chat',
      date: '2026-12-08',
      note: 'Veio um bilhete.',
      role: null,
      channel: 'written_note',
      waiting: false,
      repliedOn: '2026-12-09',
    })
    await pressAndWait(screen, 'Ver a versão anterior')
    expect(textOf(screen)).toContain('IncidenteDataQuinta-feira, 10 de dezembro')
  })

  it('changes the hours and the support, which shows even when archived', async () => {
    const { id } = await create({ type: 'short_day', date: '2026-12-10', hoursOut: 1.5 })
    const shortDay = await openEdit(id)
    expect(find(shortDay, 'TextInput', 'Horas fora da escola').props.value).toBe('1,5')
    await write(shortDay, 'Horas fora da escola', '2,25')
    await save(shortDay)
    expect(await byId(id)).toMatchObject({ hoursOut: 2.25 })

    const support = await repositories.supports.create('id-1', { text: 'Roteiro visual' })
    await repositories.supports.archive(support.id)
    const helped = await create({ type: 'worked', date: '2026-12-10', supportId: support.id })
    const screen = await openEdit(helped.id)
    await pressAndWait(screen, 'Roteiro visual. Qual apoio ajudou?')
    await pressAndWait(findAll(screen, 'Modal')[0]!, 'Não informado')
    await save(screen)
    expect(await byId(helped.id)).toMatchObject({ supportId: null })
    await pressAndWait(screen, 'Ver a versão anterior')
    expect(textOf(screen)).toContain('Qual apoio ajudou?Roteiro visual')
  })

  it('the version that was waiting for a reply says so in writing', async () => {
    const { id } = await create({ type: 'chat', date: '2026-12-10', waiting: true })
    const screen = await open(id)
    await pressAndWait(screen, 'Marcar como respondida')
    expect(textOf(screen)).not.toContain('Aguardando resposta')
    await pressAndWait(screen, 'Ver a versão anterior')
    expect(textOf(screen)).toContain('Aguardando resposta')
  })

  it('shows every version, from the latest to the oldest', async () => {
    const { id } = await create(incident)
    await repositories.entries.edit(id, { note: 'Segunda' })
    vi.setSystemTime(new Date(2026, 11, 25, 16))
    await repositories.entries.edit(id, { note: 'Terceira' })
    const screen = await open(id)
    await pressAndWait(screen, 'Ver as 2 versões anteriores')
    const text = textOf(screen)
    expect(text.indexOf('Segunda')).toBeGreaterThan(text.indexOf('Terceira'))
    expect(text.indexOf('O sinal tocou.')).toBeGreaterThan(text.indexOf('Segunda'))
  })

  it('saving with no change goes back without creating a version or saying that it changed', async () => {
    const { id } = await create(replied)
    const screen = await openEdit(id)
    await save(screen)
    expect(route().screen).toBe('entry')
    expect(await versions(id)).toEqual([])
    expect(textOf(screen)).not.toContain('Registro atualizado.')
  })

  it('two presses in a row create only one version', async () => {
    const { id } = await create(incident)
    const screen = await openEdit(id)
    await write(screen, NOTE, 'Outra')
    const button = find(screen, 'Pressable', 'Guardar alterações').props.onPress as () => void
    await act(async () => {
      button()
      button()
    })
    await wait()
    expect(await versions(id)).toHaveLength(1)
  })

  it('hours that are not a number and a reply before the chat give a notice and do not save', async () => {
    const shortDay = await create({ type: 'short_day', date: '2026-12-10' })
    const hours = await openEdit(shortDay.id)
    await write(hours, 'Horas fora da escola', '30')
    await save(hours)
    find(hours, 'Text', 'Confira as horas fora da escola para guardar.')

    const chat = await create(replied)
    const screen = await openEdit(chat.id)
    await selectDate(screen, 'Quinta-feira, 10 de dezembro', new Date(2026, 11, 20))
    await save(screen)
    find(screen, 'Text', 'O dia da resposta ficou antes da conversa. Confira as duas datas.')
    expect(await byId(chat.id)).toEqual(chat)
    expect(await byId(shortDay.id)).toEqual(shortDay)
  })

  it('does not create a second full day on the same date, and lets the existing one be edited', async () => {
    const fullDay = await create({ type: 'full_day', date: '2026-12-10' })
    const other = await create(incident)
    const screen = await openEdit(other.id)
    await pressAndWait(screen, 'Trocar o tipo')
    await pressAndWait(screen, 'Dia completo')
    await save(screen)
    find(screen, 'Text', 'Este dia já está no diário como dia completo.')
    expect(await byId(other.id)).toEqual(other)

    const same = await openEdit(fullDay.id)
    await write(same, 'Observação', 'Foi tranquilo.')
    await save(same)
    expect(await byId(fullDay.id)).toEqual({ ...fullDay, note: 'Foi tranquilo.' })
  })

  it('if it fails, says so, keeps the text and the new attempt saves once', async () => {
    const entry = await create(incident)
    const screen = await openEdit(entry.id)
    await write(screen, NOTE, 'Outra')
    vi.spyOn(repositories.entries, 'edit').mockRejectedValueOnce(new Error('full'))
    await save(screen)
    expect(textOf(screen)).toContain('Não foi possível guardar agora.')
    expect(find(screen, 'TextInput', NOTE).props.value).toBe('Outra')
    expect(await byId(entry.id)).toEqual(entry)
    await save(screen)
    expect(await versions(entry.id)).toHaveLength(1)
  })

  it('leaving with changes asks first, and without changes does not', async () => {
    const entry = await create(incident)
    const screen = await openEdit(entry.id)
    await pressAndWait(screen, 'Fechar')
    expect(route().screen).toBe('entry')
    expect(fakeSystem.alerts).toEqual([])

    await pressAndWait(screen, 'Editar')
    await write(screen, NOTE, 'Outra')
    await pressAndWait(screen, 'Fechar')
    expect(fakeSystem.alerts).toMatchObject([{ title: 'Sair sem guardar?' }])
    expect(route().screen).toBe('edit')
    await act(async () => fakeSystem.alerts[0]!.buttons[1]!.onPress!())
    expect(route().screen).toBe('entry')
    expect(await byId(entry.id)).toEqual(entry)
  })

  it('if the app closes in the middle of the edit, the entry stays as it was', async () => {
    const entry = await create(incident)
    const screen = await openEdit(entry.id)
    await write(screen, NOTE, 'Pela metade')
    await wait()
    await relaunchApp()
    expect(await byId(entry.id)).toEqual(entry)
    expect(await repositories.drafts.load('id-1')).toBeNull()
  })

  it('if it cannot be read, says so and lets the family try again', async () => {
    const { id } = await create(incident)
    const screen = await open(id)
    vi.spyOn(repositories.entries, 'byId').mockRejectedValueOnce(new Error('unreadable'))
    await pressAndWait(screen, 'Editar')
    find(screen, 'Text', 'Não foi possível abrir o registro para editar. Nada foi apagado.')
    expect(hasButton(screen, 'Guardar alterações')).toBe(false)
    await pressAndWait(screen, 'Tentar de novo')
    expect(find(screen, 'TextInput', NOTE).props.value).toBe('O sinal tocou.')
  })
})

describe('removing', () => {
  const withHistory = async () => {
    const { id } = await create({ ...incident, note: 'Primeira versão inventada' })
    vi.setSystemTime(new Date(2026, 11, 25, 15, 30))
    await repositories.entries.edit(id, { note: 'Segunda versão inventada' })
    return id
  }
  const snapshot = async () => [
    await connection.getAllAsync('SELECT * FROM entry', []),
    await connection.getAllAsync('SELECT * FROM entry_version', []),
  ]
  /** Not in the tables, nor in a free part of the file, nor in another file next to it. */
  const checkNothingLeft = async () => {
    expect(await snapshot()).toEqual([[], []])
    for (const file of readdirSync(folder)) {
      expect(readFileSync(join(folder, file)).includes('inventada'), file).toBe(false)
    }
  }

  it('Undo restores the same entry, with its history', async () => {
    const id = await withHistory()
    const before = await snapshot()
    const screen = await open(id)
    await pressAndWait(screen, 'Apagar registro')
    find(screen, 'Text', 'Registro apagado.')
    expect(textOf(screen)).toContain('Dá para desfazer até você sair desta tela')
    expect(hasButton(screen, 'Editar')).toBe(false)
    expect(fakeSystem.alerts).toEqual([])

    vi.setSystemTime(new Date(2026, 11, 26, 9))
    await act(async () => changeAppState('active'))
    await pressAndWait(screen, 'Desfazer')

    expect(await snapshot()).toEqual(before)
    expect(hasButton(screen, 'Desfazer')).toBe(false)
    find(screen, 'Text', 'Segunda versão inventada')
    await pressAndWait(screen, 'Ver a versão anterior')
    find(screen, 'Text', 'Primeira versão inventada')
    find(screen, 'Text', 'Como estava até sexta-feira, 25 de dezembro, 15:30')
  })

  it('the file has the text before the removal, so the check below is valid', async () => {
    await withHistory()
    await expect(checkNothingLeft()).rejects.toThrow()
    expect(readFileSync(join(folder, 'test.db')).includes('inventada')).toBe(true)
  })

  it('during the undo period, the entry and its history are no longer in the database', async () => {
    const screen = await open(await withHistory())
    await pressAndWait(screen, 'Apagar registro')
    expect(hasButton(screen, 'Desfazer')).toBe(true)
    await checkNothingLeft()
  })

  it('if the app closes during the undo period, the entry stays removed and nothing is left', async () => {
    const id = await withHistory()
    await pressAndWait(await open(id), 'Apagar registro')
    await relaunchApp()
    await checkNothingLeft()
    const screen = await open(id)
    find(screen, 'Text', 'Este registro não está no diário.')
    expect(hasButton(screen, 'Desfazer')).toBe(false)
  })

  it.each([
    ['closing the notice', (screen: TestInstance) => pressAndWait(screen, 'Fechar aviso')],
    // The back button belongs to the system.
    ['going back', () => act(async () => app.go({ screen: 'outside' }))],
  ])('%s ends the undo period, and nothing is left', async (_name, end) => {
    const screen = await open(await withHistory())
    await pressAndWait(screen, 'Apagar registro')
    await end(screen)
    expect(hasButton(screen, 'Desfazer')).toBe(false)
    expect(textOf(screen)).not.toContain('Dá para desfazer')
    await checkNothingLeft()
  })

  it('two presses on Remove and on Undo count as one', async () => {
    const id = await withHistory()
    const before = await snapshot()
    const screen = await open(id)
    for (const name of ['Apagar registro', 'Desfazer']) {
      const pressHandler = find(screen, 'Pressable', name).props.onPress as () => void
      await act(async () => {
        pressHandler()
        pressHandler()
      })
      await wait()
      expect(textOf(screen)).not.toContain('Não foi possível')
    }
    expect(await snapshot()).toEqual(before)
  })

  it('if the removal fails, says so and everything stays', async () => {
    const id = await withHistory()
    const before = await snapshot()
    const screen = await open(id)
    vi.spyOn(repositories.entries, 'remove').mockRejectedValueOnce(new Error('full'))
    await pressAndWait(screen, 'Apagar registro')
    expect(textOf(screen)).toContain('Não foi possível apagar agora.')
    expect(hasButton(screen, 'Editar')).toBe(true)
    expect(await snapshot()).toEqual(before)
  })

  it('after removing and after Undo, a load that fails does not deny what was done', async () => {
    const id = await withHistory()
    const before = await snapshot()
    const screen = await open(id)
    const failOnRead = () =>
      vi.spyOn(repositories.entries, 'byId').mockRejectedValueOnce(new Error('unreadable'))

    failOnRead()
    await pressAndWait(screen, 'Apagar registro')
    find(screen, 'Text', 'Registro apagado.')
    expect(textOf(screen)).not.toContain('Nada foi apagado')
    expect(textOf(screen)).not.toContain('Segunda versão inventada')
    expect(hasButton(screen, 'Editar')).toBe(false)
    expect(hasButton(screen, 'Apagar registro')).toBe(false)
    await checkNothingLeft()

    vi.restoreAllMocks()
    failOnRead()
    await pressAndWait(screen, 'Desfazer')
    expect(await snapshot()).toEqual(before)
    expect(textOf(screen)).not.toContain('Este registro não está no diário.')
    await pressAndWait(screen, 'Tentar de novo')
    find(screen, 'Text', 'Segunda versão inventada')
  })

  it('a load that fails during the removal does not say that nothing was removed either', async () => {
    const screen = await open(await withHistory())
    await pressAndWait(screen, 'Editar')
    let fail = () => {}
    vi.spyOn(repositories.entries, 'byId').mockImplementationOnce(
      () => new Promise((_, reject) => (fail = () => reject(new Error('unreadable')))),
    )
    await pressAndWait(screen, 'Fechar')
    await pressAndWait(screen, 'Apagar registro')
    await act(async () => fail())
    find(screen, 'Text', 'Registro apagado.')
    expect(textOf(screen)).not.toContain('Nada foi apagado')
  })

  it('if Undo fails, says so and lets the family try again', async () => {
    const id = await withHistory()
    const before = await snapshot()
    const screen = await open(id)
    await pressAndWait(screen, 'Apagar registro')
    vi.spyOn(repositories.entries, 'restore').mockRejectedValueOnce(new Error('full'))
    await pressAndWait(screen, 'Desfazer')
    expect(textOf(screen)).toContain('Não foi possível trazer o registro de volta.')
    await pressAndWait(screen, 'Desfazer')
    expect(await snapshot()).toEqual(before)
  })
})

describe.each(['light', 'dark'] as const)('%s mode', (scheme) => {
  it.each([false, true])('AA contrast and touch targets, pressed: %s', async (pressed) => {
    fakeSystem.scheme = scheme
    const { id } = await create(replied)
    await repositories.entries.edit(id, { note: 'Outra' })
    const check = (screen: TestInstance) => {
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
    const screen = await open(id)
    await pressAndWait(screen, 'Ver a versão anterior')
    await pressAndWait(screen, 'Editar')
    check(screen)
    await pressAndWait(screen, 'Fechar')
    await pressAndWait(screen, 'Apagar registro')
    check(screen)
  })
})
