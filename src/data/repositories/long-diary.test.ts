import { beforeAll, describe, expect, it } from 'vitest'

import { ENTRY_TYPES, type Entry } from '@/domain/entry'
import { createRepositories, type Repositories } from '.'
import type { Connection, SqlValue } from '../database/connection'
import { testConnection } from '../database/test-connection'
import { migrate } from '../database/migrate'

// About three years of fictional entries, out of order, with several on the same day.
const COUNT = 1000
const queries: { sql: string; values: SqlValue[] }[] = []
let connection: Connection
let entries: Repositories['entries']
let profileId: string
const all: Entry[] = []

beforeAll(async () => {
  const database = testConnection()
  await migrate(database)
  connection = {
    ...database,
    getAllAsync: (sql, values) => {
      queries.push({ sql, values })
      return database.getAllAsync(sql, values)
    },
  }
  let step = 0
  const repositories = createRepositories(connection, {
    newId: () => `id-${++step}`,
    now: () => new Date(Date.UTC(2026, 0, 1, 0, 0, step)),
  })
  entries = repositories.entries
  const profile = { nickname: 'Léo', grade: 8, region: 'br' }
  profileId = (await repositories.profiles.create(profile)).id
  const other = (await repositories.profiles.create({ ...profile, nickname: 'Bia' })).id
  for (let i = 0; i < COUNT; i++) {
    const type = ENTRY_TYPES[i % ENTRY_TYPES.length]!
    const date = new Date(Date.UTC(2024, 0, 1 + ((i * 7) % 600))).toISOString().slice(0, 10)
    const waiting = type === 'chat' && i % 4 === 0
    all.push(await entries.create(profileId, { type, date, waiting }))
  }
  await entries.create(other, { type: 'chat', date: '2025-01-01', waiting: true })
})

const expected = (matches: (entry: Entry) => boolean) =>
  all
    .filter(matches)
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
    .map(({ id }) => id)

describe('a diary with 1,000 entries', () => {
  it.each([
    ['no filter', {}, () => true],
    ['by type', { type: 'chat' }, ({ type }: Entry) => type === 'chat'],
    ['waiting', { waiting: true }, (r: Entry) => r.waiting],
    [
      'both together',
      { type: 'chat', waiting: true },
      (r: Entry) => r.type === 'chat' && r.waiting,
    ],
    ['together with no result', { type: 'incident', waiting: true }, () => false],
  ] as const)('returns all the ones that match, in order: %s', async (name, filter, matches) => {
    const ids = (await entries.list(profileId, filter)).map(({ id }) => id)
    expect(ids).toEqual(expected(matches))
    if (!name.includes('no ')) expect(ids.length).toBeGreaterThan(20)
  })

  it('searches by the profile index, and not the whole table', async () => {
    await entries.list(profileId, { type: 'chat', waiting: true })
    const { sql, values } = queries.at(-1)!
    const plan = await connection.getAllAsync<{ detail: string }>(
      `EXPLAIN QUERY PLAN ${sql}`,
      values,
    )
    expect(plan[0]?.detail).toContain('USING INDEX entry_by_profile (profile_id=?)')
  })
})
