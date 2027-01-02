import { beforeEach, describe, expect, it } from 'vitest'

import { supportsToReview } from '@/domain/plan'
import { newDraft } from '@/domain/draft'
import type { NewEntry } from '@/domain/entry'
import { createRepositories, type Repositories } from '.'
import type { Connection } from '../database/connection'
import { testConnection } from '../database/test-connection'
import { migrate } from '../database/migrate'

let connection: Connection
let repositories: Repositories
let profileId: string
let time: Date

const leo = { nickname: 'Léo', grade: 8, region: 'br' }

beforeEach(async () => {
  connection = testConnection()
  await migrate(connection)
  let lastId = 0
  time = new Date('2026-03-10T15:00:00.000Z')
  repositories = createRepositories(connection, {
    newId: () => `id-${++lastId}`,
    now: () => time,
  })
  profileId = (await repositories.profiles.create(leo)).id
})

const count = async (table: string) =>
  (await connection.getFirstAsync<{ n: number }>(`SELECT count(*) AS n FROM ${table}`, []))!.n

describe('profiles', () => {
  it('there is no profile before onboarding', async () => {
    await connection.runAsync('DELETE FROM profile', [])
    expect(await repositories.profiles.current()).toBeNull()
  })

  it('edits the current profile', async () => {
    await repositories.profiles.edit(profileId, { ...leo, nickname: 'Leo', grade: 9 })
    expect(await repositories.profiles.current()).toEqual({
      id: profileId,
      nickname: 'Leo',
      grade: 9,
      region: 'br',
    })
  })

  it('the database accepts more than one profile, each with its own data', async () => {
    const { profiles, goals, supports, entries, reviews } = repositories
    const other = (await profiles.create({ ...leo, nickname: 'Bia' })).id
    await goals.create(other, { text: 'Pedir uma pausa' })
    const support = await supports.create(other, { text: 'Pausa' })
    await reviews.answer(support.id, '2026-03-10', 'yes')
    await entries.create(other, { type: 'full_day', date: '2026-03-10' })

    expect((await profiles.current())?.id).toBe(profileId)
    expect(await goals.list(profileId)).toEqual([])
    expect(await supports.list(profileId)).toEqual([])
    expect(await reviews.list(profileId, '2026-03-10', '2026-03-10')).toEqual([])
    expect(await entries.list(profileId)).toEqual([])
    expect(await entries.list(other)).toHaveLength(1)
  })
})

describe('goals and supports', () => {
  it('creates, edits, archives and unarchives a goal', async () => {
    const { goals } = repositories
    const goal = await goals.create(profileId, { text: 'Participar em grupo' })
    expect(await goals.list(profileId)).toEqual([goal])
    expect(goal).toMatchObject({ criterion: null, archived: false })

    await goals.edit(goal.id, { text: 'Participar em grupo', criterion: '3 de 5 vezes' })
    await goals.archive(goal.id)
    expect(await goals.list(profileId)).toEqual([
      { ...goal, criterion: '3 de 5 vezes', archived: true },
    ])

    await goals.archive(goal.id, false)
    expect(await goals.list(profileId)).toMatchObject([{ archived: false }])
  })

  it('archiving a goal does not remove entries or reviews', async () => {
    const { goals, supports, entries, reviews } = repositories
    const goal = await goals.create(profileId, { text: 'Participar em grupo' })
    const support = await supports.create(profileId, { text: 'Roteiro visual' })
    await reviews.answer(support.id, '2026-03-04', 'yes')
    const entry = await entries.create(profileId, { type: 'incident', date: '2026-03-04' })
    const reviewsBefore = await reviews.list(profileId, '2026-03-04', '2026-03-04')

    await goals.archive(goal.id)

    expect(await goals.list(profileId)).toEqual([{ ...goal, archived: true }])
    expect(await entries.list(profileId)).toEqual([entry])
    expect(reviewsBefore).toHaveLength(1)
    expect(await reviews.list(profileId, '2026-03-04', '2026-03-04')).toEqual(reviewsBefore)
  })

  it('lists in creation order, even when created at the same instant', async () => {
    const { supports } = repositories
    for (const text of ['Roteiro visual', 'Tempo extra', 'Pausa']) {
      await supports.create(profileId, { text })
    }
    const texts = (await supports.list(profileId)).map(({ text }) => text)
    expect(texts).toEqual(['Roteiro visual', 'Tempo extra', 'Pausa'])
  })

  it('archiving a support does not change its reviews or its entries', async () => {
    const { supports, entries, reviews } = repositories
    const support = await supports.create(profileId, { text: 'Roteiro' })
    await supports.edit(support.id, { text: 'Roteiro visual' })
    await reviews.answer(support.id, '2026-03-04', 'yes')
    const entry = await entries.create(profileId, {
      type: 'worked',
      date: '2026-03-04',
      supportId: support.id,
    })

    await supports.archive(support.id)

    expect(await supports.list(profileId)).toEqual([
      { ...support, text: 'Roteiro visual', archived: true },
    ])
    expect(await reviews.list(profileId, '2026-03-04', '2026-03-04')).toHaveLength(1)
    expect(await entries.byId(entry.id)).toEqual(entry)
  })
})

describe('reviews', () => {
  it('saves one answer per week, replaces it and clears it', async () => {
    const { supports, reviews } = repositories
    const { id } = await supports.create(profileId, { text: 'Tempo extra' })
    const ofWeek = () => reviews.list(profileId, '2026-03-05', '2026-03-05')

    await reviews.answer(id, '2026-03-04', 'not_sure')
    await reviews.answer(id, '2026-03-08', 'partly')
    expect(await ofWeek()).toEqual([{ supportId: id, week: '2026-03-02', answer: 'partly' }])

    await reviews.clear(id, '2026-03-06')
    expect(await ofWeek()).toEqual([])
  })

  it('an archived support leaves the next review and stays in the previous ones', async () => {
    const { supports, reviews } = repositories
    const pause = await supports.create(profileId, { text: 'Pausa' })
    const extraTime = await supports.create(profileId, { text: 'Tempo extra' })
    await reviews.answer(pause.id, '2026-03-04', 'partly')
    await supports.archive(pause.id)

    const ofWeek = async (day: string) =>
      supportsToReview(
        await supports.list(profileId),
        await reviews.list(profileId, '2026-02-01', '2026-04-01'),
        day,
      ).map(({ id }) => id)
    expect(await ofWeek('2026-03-06')).toEqual([pause.id, extraTime.id])
    expect(await ofWeek('2026-03-11')).toEqual([extraTime.id])

    await supports.archive(pause.id, false)
    expect(await ofWeek('2026-03-11')).toEqual([pause.id, extraTime.id])
  })

  it('lists the weeks that touch the period, from the most recent to the oldest', async () => {
    const { supports, reviews } = repositories
    const { id } = await supports.create(profileId, { text: 'Tempo extra' })
    for (const week of ['2026-02-23', '2026-03-02', '2026-03-09', '2026-03-16']) {
      await reviews.answer(id, week, 'yes')
    }
    const weeks = (await reviews.list(profileId, '2026-03-08', '2026-03-15')).map(
      ({ week }) => week,
    )
    expect(weeks).toEqual(['2026-03-09', '2026-03-02'])
  })
})

describe('entries', () => {
  const chat: NewEntry = {
    type: 'chat',
    date: '2026-03-06',
    note: 'Perguntei da prova.',
    role: 'teacher',
    channel: 'whatsapp',
    waiting: true,
  }

  it('saves with only the date and loads the same', async () => {
    const { entries } = repositories
    const entry = await entries.create(profileId, { type: 'short_day', date: '2026-03-02' })
    expect(await entries.byId(entry.id)).toEqual(entry)
    expect(entry).toMatchObject({ note: null, hoursOut: null, createdAt: time.toISOString() })
  })

  it('saves all the fields and loads the same', async () => {
    const { entries } = repositories
    const withHours = await entries.create(profileId, {
      type: 'short_day',
      date: '2026-03-02',
      hoursOut: 1.25,
      role: 'principal',
      note: "Saiu cedo'; DROP TABLE entry; --",
    })
    const replied = await entries.create(profileId, {
      ...chat,
      waiting: false,
      repliedOn: '2026-03-07',
    })
    expect(await entries.byId(withHours.id)).toEqual(withHours)
    expect(await entries.byId(replied.id)).toEqual(replied)
    expect(replied.repliedOn).toBe('2026-03-07')
  })

  it('lists from the most recent to the oldest and filters', async () => {
    const { entries } = repositories
    const create = async (next: NewEntry) => (await entries.create(profileId, next)).id
    const old = await create({ type: 'incident', date: '2026-03-01' })
    const pending = await create(chat)
    const replied = await create({ ...chat, waiting: false })
    const recent = await create({ type: 'full_day', date: '2026-03-09' })
    const ids = async (filter?: Parameters<typeof entries.list>[1]) =>
      (await entries.list(profileId, filter)).map(({ id }) => id)

    expect(await ids()).toEqual([recent, replied, pending, old])
    expect(await ids({ limit: 2 })).toEqual([recent, replied])
    expect(await ids({ type: 'chat' })).toEqual([replied, pending])
    expect(await ids({ waiting: true })).toEqual([pending])
    expect(await ids({ waiting: false })).toEqual([recent, replied, old])
    expect(await ids({ from: '2026-03-01', to: '2026-03-06' })).toEqual([replied, pending, old])
    expect(await ids({ type: 'chat', waiting: true, to: '2026-03-05' })).toEqual([])
  })

  it('giving only the day of the reply takes the chat out of the pending ones', async () => {
    const { entries } = repositories
    const { id } = await entries.create(profileId, chat)

    await expect(entries.edit(id, { repliedOn: 'ontem' })).rejects.toThrow(
      'Invalid data: repliedOn',
    )
    expect(await entries.versions(id)).toEqual([])

    const replied = await entries.edit(id, { repliedOn: '2026-03-07' })
    expect(replied).toMatchObject({ waiting: false, repliedOn: '2026-03-07' })
    expect(await entries.byId(id)).toEqual(replied)
    expect(await entries.versions(id)).toMatchObject([{ data: { waiting: true, repliedOn: null } }])
  })

  it('editing saves how it was, with the time, and the most recent version comes first', async () => {
    const { entries } = repositories
    const original = await entries.create(profileId, chat)

    time = new Date('2026-03-11T09:00:00.000Z')
    await entries.edit(original.id, { note: 'Perguntei da prova de história.' })
    time = new Date('2026-03-12T09:00:00.000Z')
    const replied = await entries.edit(original.id, {
      waiting: false,
      repliedOn: '2026-03-12',
    })

    const { id, profileId: _, createdAt, ...data } = original
    expect(replied).toEqual({
      ...original,
      note: 'Perguntei da prova de história.',
      waiting: false,
      repliedOn: '2026-03-12',
    })
    expect(replied.createdAt).toBe(createdAt)
    expect(await entries.byId(id)).toEqual(replied)
    expect(await entries.versions(id)).toMatchObject([
      {
        changedAt: '2026-03-12T09:00:00.000Z',
        data: { ...data, note: 'Perguntei da prova de história.' },
      },
      { changedAt: '2026-03-11T09:00:00.000Z', data },
    ])
  })

  it('saving without changing anything does not create a version', async () => {
    const { entries } = repositories
    const entry = await entries.create(profileId, chat)
    expect(await entries.edit(entry.id, { note: ' Perguntei da prova. ' })).toEqual(entry)
    expect(await entries.versions(entry.id)).toEqual([])
  })

  it('two simultaneous edits save both versions', async () => {
    const { entries } = repositories
    const { id } = await entries.create(profileId, chat)
    await Promise.all([
      entries.edit(id, { note: 'Primeira' }),
      entries.edit(id, { note: 'Segunda' }),
    ])
    expect((await entries.byId(id))?.note).toBe('Segunda')
    const notes = (await entries.versions(id)).map(({ data }) => data.note)
    expect(notes).toEqual(['Primeira', 'Perguntei da prova.'])
  })

  it.each(['INSERT ON entry_version', 'UPDATE ON entry'])(
    'if the write fails at %s, neither the edit nor the version stays',
    async (moment) => {
      const { entries } = repositories
      const entry = await entries.create(profileId, chat)
      await connection.execAsync(
        `CREATE TRIGGER failure AFTER ${moment} BEGIN SELECT RAISE(ABORT, 'disk full'); END`,
      )
      await expect(entries.edit(entry.id, { note: 'Outra' })).rejects.toThrow('disk full')
      expect(await entries.byId(entry.id)).toEqual(entry)
      expect(await entries.versions(entry.id)).toEqual([])
    },
  )

  it('an invalid edit changes nothing', async () => {
    const { entries } = repositories
    const entry = await entries.create(profileId, chat)
    await expect(entries.edit(entry.id, { date: '2026-02-30' })).rejects.toThrow('date')
    expect(await entries.byId(entry.id)).toEqual(entry)
    expect(await entries.versions(entry.id)).toEqual([])
  })

  it('removing takes the versions with it', async () => {
    const { entries } = repositories
    const { id } = await entries.create(profileId, chat)
    await entries.edit(id, { note: 'Outra' })
    await entries.remove(id)
    expect(await entries.byId(id)).toBeNull()
    expect(await count('entry_version')).toBe(0)
  })

  const snapshot = async () => [
    await connection.getAllAsync('SELECT * FROM entry ORDER BY id', []),
    await connection.getAllAsync('SELECT * FROM entry_version ORDER BY rowid', []),
  ]

  it('restoring brings everything back the same, column by column, with the versions in order', async () => {
    const { supports, entries } = repositories
    const support = await supports.create(profileId, { text: 'Roteiro visual' })
    await entries.create(profileId, { type: 'full_day', date: '2026-03-09' })
    const { id } = await entries.create(profileId, chat)
    // Both at the same instant: only the order in the database tells which came first.
    await entries.edit(id, { repliedOn: '2026-03-07' })
    await entries.edit(id, { type: 'worked', supportId: support.id, note: "a'); --" })
    const before = await snapshot()
    const [entry, versions] = [await entries.byId(id), await entries.versions(id)]
    expect(versions).toHaveLength(2)

    time = new Date('2026-03-20T09:00:00.000Z')
    const removed = await entries.remove(id)
    expect(await count('entry')).toBe(1)
    await entries.restore(removed)

    expect(await snapshot()).toEqual(before)
    expect(await entries.byId(id)).toEqual(entry)
    expect(await entries.versions(id)).toEqual(versions)
  })

  it('if restoring fails halfway, no entry comes back without its history, and it can be repeated', async () => {
    const { entries } = repositories
    const { id } = await entries.create(profileId, chat)
    await entries.edit(id, { note: 'Outra' })
    const before = await snapshot()
    const removed = await entries.remove(id)
    await connection.execAsync(
      "CREATE TRIGGER failure AFTER INSERT ON entry_version BEGIN SELECT RAISE(ABORT, 'disk full'); END",
    )
    await expect(entries.restore(removed)).rejects.toThrow('disk full')
    expect(await entries.byId(id)).toBeNull()

    await connection.execAsync('DROP TRIGGER failure')
    await entries.restore(removed)
    expect(await snapshot()).toEqual(before)
  })

  it('the full day being edited does not duplicate itself', async () => {
    const { entries } = repositories
    const { id } = await entries.create(profileId, { type: 'full_day', date: '2026-03-09' })
    expect(await entries.hasFullDay(profileId, '2026-03-09')).toBe(true)
    expect(await entries.hasFullDay(profileId, '2026-03-09', id)).toBe(false)
  })
})

describe('draft', () => {
  const draft = { ...newDraft('chat', '2026-03-06'), note: 'Perguntei da ' }
  const next: NewEntry = { type: 'chat', date: '2026-03-06', note: 'Perguntei da prova.' }

  it('there is one per profile, and the new one replaces the previous one', async () => {
    const { profiles, drafts } = repositories
    const other = (await profiles.create({ ...leo, nickname: 'Bia' })).id
    expect(await drafts.load(profileId)).toBeNull()

    await drafts.save(profileId, draft)
    await drafts.save(profileId, { ...draft, note: 'Perguntei da prova' })
    expect(await drafts.load(profileId)).toEqual({ ...draft, note: 'Perguntei da prova' })
    expect(await count('draft')).toBe(1)
    expect(await drafts.load(other)).toBeNull()

    await drafts.remove(profileId)
    await drafts.remove(profileId)
    expect(await drafts.load(profileId)).toBeNull()
  })

  it('does not appear in the diary', async () => {
    await repositories.drafts.save(profileId, draft)
    expect(await repositories.entries.list(profileId)).toEqual([])
  })

  it('leaves the database when the entry arrives, and only when it comes from the form', async () => {
    const { drafts, entries } = repositories
    await drafts.save(profileId, draft)
    await entries.create(profileId, { type: 'full_day', date: '2026-03-06' })
    expect(await drafts.load(profileId)).toEqual(draft)

    await entries.create(profileId, next, { fromDraft: true })
    expect(await drafts.load(profileId)).toBeNull()
  })

  it.each(['INSERT ON entry', 'DELETE ON draft'])(
    'if saving fails at %s, the draft stays and the diary does not change',
    async (moment) => {
      const { drafts, entries } = repositories
      await drafts.save(profileId, draft)
      await connection.execAsync(
        `CREATE TRIGGER failure AFTER ${moment} BEGIN SELECT RAISE(ABORT, 'disk full'); END`,
      )
      await expect(entries.create(profileId, next, { fromDraft: true })).rejects.toThrow(
        'disk full',
      )
      expect(await drafts.load(profileId)).toEqual(draft)
      expect(await entries.list(profileId)).toEqual([])
    },
  )

  it('erasing the profile takes the draft with it', async () => {
    await repositories.drafts.save(profileId, draft)
    await connection.runAsync('DELETE FROM profile', [])
    expect(await count('draft')).toBe(0)
  })
})

it('reports when the item does not exist, instead of pretending that it was saved', async () => {
  const { profiles, goals, supports, entries, reviews } = repositories
  const note = { note: 'Uma frase' }
  await expect(profiles.edit('nenhum', leo)).rejects.toThrow('no longer exists')
  await expect(goals.archive('none')).rejects.toThrow('no longer exists')
  await expect(supports.archive('nenhum')).rejects.toThrow('no longer exists')
  await expect(entries.edit('nenhum', note)).rejects.toThrow('no longer exists')
  await expect(entries.remove('nenhum')).rejects.toThrow('no longer exists')
  await expect(reviews.answer('nenhum', '2026-03-10', 'yes')).rejects.toThrow('FOREIGN KEY')
})
