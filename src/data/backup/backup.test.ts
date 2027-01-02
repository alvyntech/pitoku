import { scrypt } from 'react-native-quick-crypto'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { BackupFailure } from '@/domain/backup'
import type { Connection } from '../database/connection'
import { newDraft } from '@/domain/draft'
import { testConnection } from '../database/test-connection'
import { migrate } from '../database/migrate'
import { MIGRATIONS } from '../database/migrations'
import { createRepositories } from '../repositories'
import { open, close } from './cipher'
import { openBackup, createBackup } from './backup'
import { checkDiary, dumpDiary, summarizeDiary, replaceDiary } from './diary'

// The encryption stays real. The mock only tells whether the derivation, the expensive part, was called.
vi.mock('react-native-quick-crypto', async (original) => {
  const library = await original<typeof import('node:crypto')>()
  return { ...library, scrypt: vi.fn(library.scrypt) }
})

const PASSWORD = 'girafa azul no telhado'
const NOW = new Date('2026-03-10T15:00:00.000Z')
const openMemory = async () => testConnection()

/** Another device, with a different fictional diary. */
let source: Connection
let destination: Connection

async function newDatabase(prefix: string) {
  const connection = testConnection()
  await migrate(connection)
  let last = 0
  return {
    connection,
    ...createRepositories(connection, { newId: () => `${prefix}${++last}`, now: () => NOW }),
  }
}

async function leoDiary() {
  const { connection, profiles, goals, supports, drafts, entries, reviews } =
    await newDatabase('leo-')
  const { id } = await profiles.create({ nickname: 'Léo', grade: 8, region: 'br' })
  await goals.create(id, { text: 'Pedir uma pausa', criterion: 'Em 3 de 5 vezes' })
  await goals.archive((await goals.create(id, { text: 'Participar em grupo' })).id)
  // Created at the same instant: only the order in the database tells which came first.
  const visualSchedule = await supports.create(id, { text: 'Roteiro visual 🗺️' })
  await supports.create(id, { text: 'Tempo extra' })
  await reviews.answer(visualSchedule.id, '2026-03-04', 'partly')
  await entries.create(id, { type: 'short_day', date: '2026-03-02', hoursOut: 1.25 })
  await entries.create(id, { type: 'worked', date: '2026-03-03', supportId: visualSchedule.id })
  const chat = await entries.create(id, {
    type: 'chat',
    date: '2026-03-06',
    note: "Perguntei da prova.\n“Sim”, disseram'; DROP TABLE entry; --",
    role: 'teacher',
    channel: 'whatsapp',
    waiting: true,
  })
  await entries.edit(chat.id, { repliedOn: '2026-03-07' })
  await drafts.save(id, { ...newDraft('incident', '2026-03-10'), note: 'O sinal ' })
  return connection
}

async function biaDiary() {
  const { connection, profiles, entries } = await newDatabase('bia-')
  const { id } = await profiles.create({ nickname: 'Bia', grade: 2, region: 'br' })
  await entries.create(id, { type: 'full_day', date: '2026-03-09' })
  return connection
}

const TABLES = ['profile', 'goal', 'support', 'weekly_review', 'entry', 'entry_version', 'draft']
const snapshot = (connection: Connection) =>
  Promise.all(TABLES.map((table) => connection.getAllAsync(`SELECT rowid, * FROM ${table}`, [])))

const failure = (reason: BackupFailure) =>
  expect.objectContaining({ name: 'InvalidBackupError', failure: reason })

beforeEach(async () => {
  source = await leoDiary()
  destination = await biaDiary()
})

it('takes the whole diary to another device, with versions, links and order', async () => {
  const file = await createBackup(source, PASSWORD, NOW)
  const before = await snapshot(destination)

  const backup = await openBackup(file, PASSWORD, openMemory)
  expect(backup).toMatchObject({
    createdAt: NOW.toISOString(),
    summary: { nickname: 'Léo', entries: 3, goals: 2, supports: 2 },
  })
  // Checking replaces nothing.
  expect(await snapshot(destination)).toEqual(before)

  await replaceDiary(destination, backup)
  expect(await snapshot(destination)).toEqual(await snapshot(source))
  expect((await snapshot(source)).every((rows) => rows.length > 0)).toBe(true)
  // Foreign keys are still enforced after the replacement.
  await expect(
    destination.runAsync("INSERT INTO goal VALUES ('m', 'nenhum', 'x', NULL, 0, 'x')", []),
  ).rejects.toThrow('FOREIGN KEY')
})

it('restores on a device that has no diary yet', async () => {
  const { connection: empty } = await newDatabase('x-')
  expect(await summarizeDiary(empty)).toBeNull()
  const file = await createBackup(source, PASSWORD, NOW)
  await replaceDiary(empty, await openBackup(file, PASSWORD, openMemory))
  expect(await snapshot(empty)).toEqual(await snapshot(source))
})

it('the file does not show the nickname or what was written', async () => {
  const file = Buffer.from(await createBackup(source, PASSWORD, NOW))
  const plainText = await dumpDiary(source, NOW)
  for (const excerpt of ['Léo', 'Pedir uma pausa', 'whatsapp', 'entry', 'createdAt', '2026']) {
    expect(plainText).toContain(excerpt)
    for (const encoding of ['utf8', 'utf16le'] as const) {
      expect(file.includes(Buffer.from(excerpt, encoding))).toBe(false)
    }
  }
  expect(file.includes(PASSWORD)).toBe(false)
})

it('two equal backups come out different', async () => {
  const content = new Uint8Array(64)
  const [a, b] = await Promise.all([close(content, PASSWORD), close(content, PASSWORD)])
  expect(Buffer.from(a).subarray(10, 38)).not.toEqual(Buffer.from(b).subarray(10, 38))
  expect(Buffer.from(a).subarray(42)).not.toEqual(Buffer.from(b).subarray(42))
})

it('the password with an accent opens, whether the accent comes joined to the letter or separate', async () => {
  const file = await close(new Uint8Array([1, 2, 3]), 'maçã no telhado'.normalize('NFD'))
  expect([...(await open(file, 'maçã no telhado'.normalize('NFC')))]).toEqual([1, 2, 3])
})

describe('a backup that is no good', () => {
  let file: Uint8Array
  beforeEach(async () => {
    file = await createBackup(source, PASSWORD, NOW)
  })

  const reject = async (backup: Uint8Array, password: string, reason: BackupFailure) => {
    const before = await snapshot(destination)
    await expect(openBackup(backup, password, openMemory)).rejects.toEqual(failure(reason))
    expect(await snapshot(destination)).toEqual(before)
  }
  const change = (offset: number, value: (byte: number) => number) => {
    const changed = file.slice()
    changed[offset] = value(changed.at(offset)!)
    return changed
  }

  it.each(['girafa azul no telhadO', 'girafa azul no telhado ', ''])(
    'with the wrong password “%s”',
    (password) => reject(file, password, 'wont-open'),
  )

  it('cut at any point', async () => {
    for (const size of [7, 10, 41, 42, 43, 200, file.length - 16, file.length - 1]) {
      await reject(file.slice(0, size), PASSWORD, 'incomplete')
    }
  })

  it.each([
    ['the cost', 7],
    ['the repeated memory', 9],
    ['the salt', 10],
    ['the IV', 37],
    ['the start of the content', 42],
    ['the middle of the content', 300],
  ])('with %s changed', (_part, offset) => {
    const replacement =
      offset === 7 ? () => 15 : offset === 9 ? () => 1 : (byte: number) => byte ^ 1
    return reject(change(offset, replacement), PASSWORD, 'wont-open')
  })

  it('with the auth tag changed', () =>
    reject(
      change(file.length - 1, (byte) => byte ^ 1),
      PASSWORD,
      'wont-open',
    ))

  it('with extra bytes at the end', () => reject(new Uint8Array([...file, 0]), PASSWORD, 'damaged'))

  it.each([
    ['too much memory', 7, 30],
    ['too little memory', 7, 1],
    ['a different r', 8, 255],
    ['too many repetitions', 9, 255],
    ['no repetition', 9, 0],
  ])('that asks for %s, without spending time on it', async (_testCase, offset, value) => {
    vi.mocked(scrypt).mockClear()
    await expect(
      open(
        change(offset, () => value),
        PASSWORD,
      ),
    ).rejects.toEqual(failure('damaged'))
    expect(scrypt).not.toHaveBeenCalled()

    // The same path, with the right cost, goes through the derivation.
    await open(file, PASSWORD)
    expect(scrypt).toHaveBeenCalledOnce()
  })

  it('made in a future format', async () => {
    await reject(
      change(6, () => 2),
      PASSWORD,
      'newer',
    )
    // A new format may have a smaller header than the current one.
    await reject(change(6, () => 2).slice(0, 20), PASSWORD, 'newer')
  })

  it('that is another file', async () => {
    await reject(new Uint8Array(), PASSWORD, 'not-a-backup')
    await reject(new TextEncoder().encode('%PDF-1.7 '.repeat(20)), PASSWORD, 'not-a-backup')
  })
})

describe('the content, after decryption', () => {
  type Change = (content: { version: unknown; createdAt: unknown; tables: any }) => void
  const withChange = async (change: Change) => {
    const content = JSON.parse(await dumpDiary(source, NOW))
    change(content)
    return JSON.stringify(content)
  }

  it.each<[string, Change]>([
    ['without a version', (c) => delete c.version],
    ['without a date', (c) => delete c.createdAt],
    ['without tables', (c) => delete c.tables],
    ['without one table', (c) => delete c.tables.support],
    ['with an extra table', (c) => (c.tables['profile; DROP TABLE profile'] = [])],
    ['without a profile', (c) => TABLES.forEach((table) => (c.tables[table] = []))],
    ['without one column', (c) => delete c.tables.entry[0].note],
    ['with an extra column', (c) => (c.tables.entry[0].other = 'x')],
    ['with a type that does not exist', (c) => (c.tables.entry[0].type = 'denuncia')],
    ['with a role that does not exist', (c) => (c.tables.entry[2].role = 'Fulana')],
    ['with a date that does not exist', (c) => (c.tables.entry[0].date = '2026-02-30')],
    ['with a repeated entry', (c) => c.tables.entry.push(c.tables.entry[0])],
    ['with a broken link', (c) => (c.tables.entry[1].support_id = 'nenhum')],
    ['with an unreadable version', (c) => (c.tables.entry_version[0].content = '{')],
    ['with a week that is not a Monday', (c) => (c.tables.weekly_review[0].week = '2026-03-04')],
    ['with an empty nickname', (c) => (c.tables.profile[0].nickname = ' ')],
  ])('%s, is rejected without saying what was in it', async (_testCase, change) => {
    await expect(checkDiary(await withChange(change), openMemory)).rejects.toEqual(
      failure('damaged'),
    )
  })

  it('that is not JSON is rejected', () =>
    expect(checkDiary('Léo', openMemory)).rejects.toEqual(failure('damaged')))

  it('from a newer database asks to update the app', async () => {
    const text = await withChange((c) => (c.version = MIGRATIONS.length + 1))
    await expect(checkDiary(text, openMemory)).rejects.toEqual(failure('newer'))
  })

  it('from an older database goes through the missing migrations', async () => {
    const text = await dumpDiary(source, NOW)
    const migrations = [
      ...MIGRATIONS,
      "ALTER TABLE goal ADD COLUMN color TEXT NOT NULL DEFAULT 'azul'; CREATE TABLE new_table (id TEXT) STRICT;",
    ]
    const { tables } = await checkDiary(text, openMemory, migrations)
    expect(tables.goal).toMatchObject([{ color: 'azul' }, { color: 'azul' }])
    expect(tables.new_table).toEqual([])

    const { connection: updated } = await newDatabase('x-')
    await migrate(updated, migrations)
    await replaceDiary(updated, await checkDiary(text, openMemory, migrations))
    expect(await updated.getAllAsync('SELECT text, color FROM goal', [])).toEqual([
      { text: 'Pedir uma pausa', color: 'azul' },
      { text: 'Participar em grupo', color: 'azul' },
    ])
  })
})

it.each(['DELETE ON entry', 'INSERT ON profile', 'INSERT ON entry_version'])(
  'if the replacement fails at %s, the current diary stays whole',
  async (moment) => {
    const before = await snapshot(destination)
    const backup = await checkDiary(await dumpDiary(source, NOW), openMemory)
    await destination.execAsync(
      `CREATE TRIGGER failure AFTER ${moment} BEGIN SELECT RAISE(ABORT, 'disk full'); END`,
    )
    await expect(replaceDiary(destination, backup)).rejects.toThrow('disk full')
    expect(await snapshot(destination)).toEqual(before)

    await destination.execAsync('DROP TRIGGER failure')
    await replaceDiary(destination, backup)
    expect((await summarizeDiary(destination))?.nickname).toBe('Léo')
  },
)

it('if the link only breaks at the end, the current diary stays whole', async () => {
  const before = await snapshot(destination)
  const backup = await checkDiary(await dumpDiary(source, NOW), openMemory)
  backup.tables.profile = []
  await expect(replaceDiary(destination, backup)).rejects.toThrow('FOREIGN KEY')
  expect(await snapshot(destination)).toEqual(before)
})

it('all the columns of the database fit in JSON', async () => {
  // A BLOB would become an object, and the failure would only show up when restoring.
  const types = await source.getAllAsync<{ type: string }>(
    `SELECT DISTINCT c.type FROM pragma_table_list t JOIN pragma_table_info(t.name) c
     WHERE t.schema = 'main' AND t.type = 'table' AND t.name NOT LIKE 'sqlite_%'`,
    [],
  )
  expect(types.map(({ type }) => type).sort()).toEqual(['INTEGER', 'REAL', 'TEXT'])
})
