import { act, useEffect } from 'react'
import { beforeEach, expect, it, vi } from 'vitest'
import type { TestInstance } from 'test-renderer'

import type { Connection } from '@/data/database/connection'
import { testConnection } from '@/data/database/test-connection'
import { migrate } from '@/data/database/migrate'
import { DatabaseGate } from '@/features/database/DatabaseGate'
import { RegionProvider } from '@/features/region/RegionProvider'
import { ProfileGate } from '@/features/profile/ProfileGate'
import { PlanScreen } from '@/features/plan/PlanScreen'
import { fakeSystem } from './helpers/react-native'
import { find, render, textOf, press, findAll } from './helpers/render'

// The screen on a real SQLite. Only the encrypted opening and the navigation are fake.
const device = vi.hoisted(() => ({ database: undefined as unknown }))
let lastId = 0
vi.mock('expo-crypto', () => ({ randomUUID: () => `id-${++lastId}` }))
vi.mock('@/data/database/database', () => ({
  openDatabase: async () => ({ type: 'open', database: device.database }),
}))
const navigate = vi.hoisted(() => vi.fn())
const tab = vi.hoisted(() => ({ focused: true, effects: new Set<() => void>() }))
vi.mock('expo-router', async () => ({
  Stack: (await import('./helpers/expo-router-stack')).stackParts,
  useRouter: () => ({ navigate }),
  usePreventRemove: () => {},
  useFocusEffect: (effect: () => () => void) =>
    useEffect(() => {
      tab.effects.add(effect)
      const cleanUp = tab.focused ? effect() : undefined
      return () => {
        tab.effects.delete(effect)
        cleanUp?.()
      }
    }, [effect]),
}))

const QUESTION = 'Como vamos saber que esta meta foi alcançada?'
const TEXT = 'O que queremos alcançar?'
const SUPPORT = 'Qual apoio foi combinado?'
const CRITERION = 'Como saber se a meta foi alcançada?'
let connection: Connection

beforeEach(async () => {
  connection = testConnection()
  await migrate(connection)
  await connection.runAsync(
    "INSERT INTO profile (id, nickname, grade, region, created_at) VALUES ('p1', 'Léo', 8, 'br', '2026-03-10T15:00:00.000Z')",
    [],
  )
  device.database = connection
  tab.focused = true
  tab.effects.clear()
  fakeSystem.alerts = []
  fakeSystem.focuses = []
  fakeSystem.announcements = []
})

// The test database answers in a later turn of the event loop.
const wait = () => act(async () => new Promise<void>((resolve) => setTimeout(resolve, 20)))

async function open() {
  const screen = await render(
    <RegionProvider>
      <DatabaseGate>
        <ProfileGate>
          <PlanScreen />
        </ProfileGate>
      </DatabaseGate>
    </RegionProvider>,
  )
  await wait()
  return screen
}

const pressButton = async (screen: TestInstance, label: string) => {
  await press(screen, 'Pressable', label)
  await wait()
}

const write = (screen: TestInstance, field: string, text: string) =>
  act(async () =>
    (find(screen, 'TextInput', field).props.onChangeText as (value: string) => void)(text),
  )

async function addGoal(screen: TestInstance, text: string, criterion = '') {
  await pressButton(screen, 'Adicionar meta')
  await write(screen, TEXT, text)
  await write(screen, CRITERION, criterion)
  await pressButton(screen, 'Guardar meta')
}

const questions = (screen: TestInstance) =>
  findAll(screen, 'Text').filter((node) => textOf(node) === QUESTION).length
const savedGoals = () =>
  connection.getAllAsync('SELECT text, criterion, archived FROM goal ORDER BY rowid', [])
const failOn = (moment: string) =>
  connection.execAsync(
    `CREATE TRIGGER failure BEFORE ${moment} ON goal BEGIN SELECT RAISE(ABORT, 'disk full'); END`,
  )

it('every active goal without a criterion shows the question, and the fourth goal is not blocked', async () => {
  const screen = await open()
  expect(textOf(screen)).toContain('Duas ou três já bastam')
  expect(questions(screen)).toBe(0)

  await addGoal(screen, ' Participar em grupo ')
  await addGoal(screen, 'Começar a tarefa', 'Em 3 de 5 atividades')
  await addGoal(screen, 'Pedir uma pausa', '   ')
  await addGoal(screen, 'Guardar o material')

  expect(findAll(screen, 'Modal')).toEqual([])
  expect(questions(screen)).toBe(3)
  expect(findAll(screen, 'Text').filter((node) => textOf(node) === 'Em aberto')).toHaveLength(3)
  find(screen, 'Text', 'Em 3 de 5 atividades')
  expect(await savedGoals()).toEqual([
    { text: 'Participar em grupo', criterion: null, archived: 0 },
    { text: 'Começar a tarefa', criterion: 'Em 3 de 5 atividades', archived: 0 },
    { text: 'Pedir uma pausa', criterion: null, archived: 0 },
    { text: 'Guardar o material', criterion: null, archived: 0 },
  ])
  expect(questions(await open())).toBe(3)
})

it('filling in the criterion removes the question, and clearing the criterion brings it back', async () => {
  const screen = await open()
  await addGoal(screen, 'Participar em grupo')
  expect(questions(screen)).toBe(1)

  await pressButton(screen, 'Editar: Participar em grupo')
  expect(find(screen, 'TextInput', TEXT).props.value).toBe('Participar em grupo')
  await write(screen, CRITERION, 'Em 3 de 5 conversas')
  await pressButton(screen, 'Guardar meta')
  expect(questions(screen)).toBe(0)
  find(screen, 'Text', 'Em 3 de 5 conversas')
  expect(await savedGoals()).toMatchObject([{ criterion: 'Em 3 de 5 conversas' }])

  await pressButton(screen, 'Editar: Participar em grupo')
  await write(screen, CRITERION, '')
  await pressButton(screen, 'Guardar meta')
  expect(questions(screen)).toBe(1)
  expect(await savedGoals()).toMatchObject([{ criterion: null }])
})

it('archiving takes the goal and the question out of the plan, and Undo restores them', async () => {
  const screen = await open()
  await addGoal(screen, 'Participar em grupo')
  await pressButton(screen, 'Arquivar: Participar em grupo')

  expect(textOf(screen)).toContain('Meta arquivada.')
  expect(textOf(screen)).not.toContain('Participar em grupo')
  expect(questions(screen)).toBe(0)
  expect(await savedGoals()).toMatchObject([{ archived: 1 }])

  await pressButton(screen, 'Desfazer')
  expect(textOf(screen)).not.toContain('Meta arquivada.')
  expect(questions(screen)).toBe(1)
  expect(await savedGoals()).toMatchObject([{ archived: 0 }])
})

it('shows the archived ones without the question and lets them go back to the plan', async () => {
  const before = await open()
  await addGoal(before, 'Participar em grupo')
  await pressButton(before, 'Arquivar: Participar em grupo')

  const screen = await open()
  await pressButton(screen, 'Ver 1 meta arquivada')
  find(screen, 'Text', 'Participar em grupo')
  expect(questions(screen)).toBe(0)

  await pressButton(screen, 'Devolver ao plano: Participar em grupo')
  expect(questions(screen)).toBe(1)
  expect(await savedGoals()).toMatchObject([{ archived: 0 }])
})

it('archiving two in a row announces both', async () => {
  const screen = await open()
  await addGoal(screen, 'Participar em grupo')
  await addGoal(screen, 'Pedir uma pausa')
  await pressButton(screen, 'Arquivar: Participar em grupo')
  await pressButton(screen, 'Arquivar: Pedir uma pausa')
  expect(fakeSystem.announcements).toEqual(['Meta arquivada.', 'Meta arquivada.'])
})

it('without text, says what is missing, moves the focus to the field and does not save', async () => {
  const screen = await open()
  await addGoal(screen, '  ', 'Em 3 de 5 vezes')
  expect(textOf(screen)).toContain('Escreva uma frase para guardar a meta.')
  expect(fakeSystem.focuses).toEqual([TEXT])
  expect(await savedGoals()).toEqual([])
})

it('closing the sheet with text asks first; without a change, it closes at once', async () => {
  const screen = await open()
  await pressButton(screen, 'Adicionar meta')
  await pressButton(screen, 'Fechar')
  expect(findAll(screen, 'Modal')).toEqual([])
  expect(fakeSystem.alerts).toEqual([])

  await pressButton(screen, 'Adicionar meta')
  await write(screen, TEXT, 'Participar em grupo')
  await pressButton(screen, 'Fechar')
  expect(find(screen, 'TextInput', TEXT).props.value).toBe('Participar em grupo')
  const leave = fakeSystem.alerts[0]!.buttons.find(({ text }) => text === 'Sair sem guardar')
  await act(async () => leave!.onPress!())
  expect(findAll(screen, 'Modal')).toEqual([])
  expect(await savedGoals()).toEqual([])
})

it('if it cannot save, keeps the text; retrying saves only once', async () => {
  const screen = await open()
  await failOn('INSERT')
  await addGoal(screen, 'Participar em grupo')
  expect(textOf(screen)).toContain('Não foi possível guardar agora.')
  expect(find(screen, 'TextInput', TEXT).props.value).toBe('Participar em grupo')

  await connection.execAsync('DROP TRIGGER failure')
  await pressButton(screen, 'Guardar meta')
  expect(findAll(screen, 'Modal')).toEqual([])
  expect(await savedGoals()).toHaveLength(1)
})

it('if it cannot archive, says so and the goal stays in the plan', async () => {
  const screen = await open()
  await addGoal(screen, 'Participar em grupo')
  await failOn('UPDATE')
  await pressButton(screen, 'Arquivar: Participar em grupo')
  expect(textOf(screen)).toContain('Não foi possível guardar agora. Tente de novo.')
  expect(questions(screen)).toBe(1)
})

it.each(['create', 'edit'])(
  'the notice that it did not archive goes away after you %s a goal',
  async (action) => {
    const screen = await open()
    await addGoal(screen, 'Participar em grupo')
    await failOn('UPDATE')
    await pressButton(screen, 'Arquivar: Participar em grupo')
    expect(textOf(screen)).toContain('Não foi possível guardar agora.')

    await connection.execAsync('DROP TRIGGER failure')
    if (action === 'create') {
      await addGoal(screen, 'Pedir uma pausa')
    } else {
      await pressButton(screen, 'Editar: Participar em grupo')
      await write(screen, CRITERION, 'Em 3 de 5 conversas')
      await pressButton(screen, 'Guardar meta')
    }
    expect(findAll(screen, 'Modal')).toEqual([])
    expect(textOf(screen)).not.toContain('Não foi possível guardar agora.')
  },
)

it('saving from the sheet does not take away the Undo of another goal', async () => {
  const screen = await open()
  await addGoal(screen, 'Participar em grupo')
  await pressButton(screen, 'Arquivar: Participar em grupo')
  await addGoal(screen, 'Pedir uma pausa')
  await pressButton(screen, 'Desfazer')
  expect(await savedGoals()).toMatchObject([{ archived: 0 }, { archived: 0 }])
})

/** Every read fails until the returned function is called. */
function failReads() {
  let fail = true
  device.database = {
    ...connection,
    getAllAsync: async (...query: Parameters<Connection['getAllAsync']>) => {
      if (fail) throw new Error('read failed')
      return connection.getAllAsync(...query)
    },
  }
  return () => {
    fail = false
  }
}

async function focusTab() {
  await act(async () => tab.effects.forEach((effect) => effect()))
  await wait()
}

it('a failure to load is only read aloud when the person opens the tab', async () => {
  failReads()
  tab.focused = false
  const screen = await open()
  expect(fakeSystem.announcements).toEqual([])
  await focusTab()
  expect(textOf(screen)).toContain('Não foi possível mostrar as metas agora.')
  expect(fakeSystem.announcements).toHaveLength(2)
})

it('if it cannot load again when coming back, the goals stay in view', async () => {
  const screen = await open()
  await addGoal(screen, 'Participar em grupo')
  vi.spyOn(connection, 'getAllAsync').mockRejectedValue(new Error('read failed'))
  await focusTab()
  find(screen, 'Text', 'Participar em grupo')
  expect(textOf(screen)).not.toContain('Não foi possível')
})

it('if it cannot load the goals, says so and lets the family try again', async () => {
  const allowReads = failReads()
  const screen = await open()
  expect(textOf(screen)).toContain('Não foi possível mostrar as metas agora.')
  expect(() => find(screen, 'Pressable', 'Adicionar meta')).toThrow()

  allowReads()
  await pressButton(screen, 'Tentar de novo')
  find(screen, 'Pressable', 'Adicionar meta')
})

const savedSupports = () =>
  connection.getAllAsync('SELECT text, archived FROM support ORDER BY rowid', [])

async function addSupport(screen: TestInstance, text: string) {
  await pressButton(screen, 'Adicionar apoio')
  await write(screen, SUPPORT, text)
  await pressButton(screen, 'Guardar apoio')
}

it('explains what a support is and creates one with only the name', async () => {
  const screen = await open()
  expect(textOf(screen)).toContain('Um apoio é um ajuste combinado com a escola')
  expect(textOf(screen)).toContain('Copie os do PEI')

  await pressButton(screen, 'Adicionar apoio')
  expect(findAll(screen, 'TextInput')).toHaveLength(1)
  await write(screen, SUPPORT, ' Prova em sala separada ')
  await pressButton(screen, 'Guardar apoio')

  expect(findAll(screen, 'Modal')).toEqual([])
  expect(await savedSupports()).toEqual([{ text: 'Prova em sala separada', archived: 0 }])
  find(await open(), 'Text', 'Prova em sala separada')
})

it('edits a support, without offering examples', async () => {
  const screen = await open()
  await addSupport(screen, 'Tempo extra')
  await pressButton(screen, 'Editar: Tempo extra')
  expect(find(screen, 'TextInput', SUPPORT).props.value).toBe('Tempo extra')
  await write(screen, SUPPORT, '')
  expect(textOf(screen)).not.toContain('comece por um exemplo')
  await write(screen, SUPPORT, 'Tempo extra na prova')
  await pressButton(screen, 'Guardar apoio')
  find(screen, 'Text', 'Tempo extra na prova')
  expect(await savedSupports()).toEqual([{ text: 'Tempo extra na prova', archived: 0 }])
})

it('archiving takes the support out of the plan, and Undo or Unarchive brings it back', async () => {
  const screen = await open()
  await addSupport(screen, 'Tempo extra')
  await pressButton(screen, 'Arquivar: Tempo extra')
  expect(textOf(screen)).toContain('Apoio arquivado.')
  expect(textOf(screen)).not.toContain('Tempo extra')
  expect(await savedSupports()).toMatchObject([{ archived: 1 }])
  await pressButton(screen, 'Desfazer')
  expect(await savedSupports()).toMatchObject([{ archived: 0 }])

  await pressButton(screen, 'Arquivar: Tempo extra')
  await pressButton(screen, 'Ver 1 apoio arquivado')
  await pressButton(screen, 'Devolver ao plano: Tempo extra')
  find(screen, 'Pressable', 'Arquivar: Tempo extra')
  expect(await savedSupports()).toMatchObject([{ archived: 0 }])
})

it('an example only fills in the field: nothing is saved unless the person asks', async () => {
  const example = 'Pausa em local tranquilo'
  const screen = await open()
  await pressButton(screen, 'Adicionar apoio')
  await pressButton(screen, 'Guardar apoio')
  expect(textOf(screen)).toContain('Escreva uma frase para guardar o apoio.')

  await pressButton(screen, example)
  expect(textOf(screen)).not.toContain('Escreva uma frase para guardar o apoio.')
  expect(find(screen, 'TextInput', SUPPORT).props.value).toBe(example)
  expect(await savedSupports()).toEqual([])

  await pressButton(screen, 'Guardar apoio')
  expect(await savedSupports()).toEqual([{ text: example, archived: 0 }])

  await pressButton(screen, 'Adicionar apoio')
  expect(() => find(screen, 'Pressable', example)).toThrow()
  find(screen, 'Pressable', 'Tempo extra para as tarefas')
})

it('the examples go away when the person writes, so that a press does not erase the sentence', async () => {
  const screen = await open()
  await pressButton(screen, 'Adicionar apoio')
  await write(screen, SUPPORT, 'Prova em sala separada')
  expect(() => find(screen, 'Pressable', 'Pausa em local tranquilo')).toThrow()
  await write(screen, SUPPORT, '')
  find(screen, 'Pressable', 'Pausa em local tranquilo')
})

it('with any support, even archived, opens the weekly review', async () => {
  const screen = await open()
  expect(() => find(screen, 'Pressable', 'Revisar apoios')).toThrow()
  await addSupport(screen, 'Tempo extra')
  await pressButton(screen, 'Revisar apoios')
  expect(navigate).toHaveBeenLastCalledWith('/weekly-review')
  await pressButton(screen, 'Arquivar: Tempo extra')
  find(screen, 'Pressable', 'Revisar apoios')
})
