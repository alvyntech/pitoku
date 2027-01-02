import type { IsoDate } from '@/domain/date'
import {
  sameData,
  changeEntry,
  prepareEntry,
  type EntryData,
  type NewEntry,
  type Entry,
  type EntryType,
  type EntryVersion,
} from '@/domain/entry'
import { inTransaction, type Connection, type SqlValue } from '../database/connection'
import { writeOne, type Runtime } from './runtime'

export type EntryFilter = {
  type?: EntryType
  waiting?: boolean
  /** Both days are included in the period. */
  from?: IsoDate
  to?: IsoDate
  /** Only the most recent ones. */
  limit?: number
}

/**
 * What left the database on removal: the entry and its versions, column by column. It exists only in
 * memory, for the undo. Whoever receives it neither reads nor changes it: pass it whole to `restore`, or
 * drop it.
 */
export type RemovedEntry = {
  readonly entry: Record<string, SqlValue>
  readonly versions: readonly Record<string, SqlValue>[]
}

type Row = Omit<Entry, 'waiting'> & { waiting: number }

const SELECT = `SELECT id, profile_id AS profileId, type, date, note, role, channel,
  hours_out AS hoursOut, waiting,
  replied_on AS repliedOn, support_id AS supportId, created_at AS createdAt
  FROM entry`

const fromRow = (row: Row): Entry => ({
  ...row,
  waiting: row.waiting === 1,
})

/** In the order of the columns in `create` and `edit`. */
const valuesOf = (data: EntryData): SqlValue[] => [
  data.type,
  data.date,
  data.note,
  data.role,
  data.channel,
  data.hoursOut,
  data.waiting ? 1 : 0,
  data.repliedOn,
  data.supportId,
]

/** The column names come from the database itself, never from outside. */
const insert = (connection: Connection, table: string, row: Record<string, SqlValue>) => {
  const columns = Object.keys(row)
  return connection.runAsync(
    `INSERT INTO ${table} (${columns.join(', ')}) VALUES (${columns.map(() => '?').join(', ')})`,
    Object.values(row),
  )
}

export function entryRepository(connection: Connection, { newId, now }: Runtime) {
  async function byId(id: string): Promise<Entry | null> {
    const row = await connection.getFirstAsync<Row>(`${SELECT} WHERE id = ?`, [id])
    return row && fromRow(row)
  }

  return {
    byId,

    /** From the most recent to the oldest. */
    async list(profileId: string, filter: EntryFilter = {}): Promise<Entry[]> {
      const conditions = ['profile_id = ?']
      const values: SqlValue[] = [profileId]
      const filterBy = (condition: string, value: SqlValue | undefined) => {
        if (value === undefined) return
        conditions.push(condition)
        values.push(value)
      }
      filterBy('type = ?', filter.type)
      filterBy('waiting = ?', filter.waiting === undefined ? undefined : Number(filter.waiting))
      filterBy('date >= ?', filter.from)
      filterBy('date <= ?', filter.to)

      // In SQLite, a negative limit is the same as none.
      const rows = await connection.getAllAsync<Row>(
        `${SELECT} WHERE ${conditions.join(' AND ')}
         ORDER BY date DESC, created_at DESC, rowid DESC LIMIT ?`,
        [...values, filter.limit ?? -1],
      )
      return rows.map(fromRow)
    },

    /** `exceptId` is the entry being edited: it does not duplicate itself. */
    async hasFullDay(profileId: string, date: IsoDate, exceptId = ''): Promise<boolean> {
      const row = await connection.getFirstAsync(
        `SELECT 1 FROM entry
         WHERE profile_id = ? AND type = 'full_day' AND date = ? AND id <> ?`,
        [profileId, date, exceptId],
      )
      return row !== null
    },

    /**
     * With `fromDraft`, the draft leaves the database in the same transaction. If the app closes midway, one
     * or the other stays, never both.
     */
    async create(profileId: string, next: NewEntry, { fromDraft = false } = {}): Promise<Entry> {
      const data = prepareEntry(next)
      const entry = {
        id: newId(),
        profileId,
        ...data,
        createdAt: now().toISOString(),
      }
      await writeOne(
        connection,
        `INSERT INTO entry (type, date, note, role, channel, hours_out, waiting,
           replied_on, support_id, id, profile_id, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [...valuesOf(data), entry.id, profileId, entry.createdAt],
        async () => {
          if (fromDraft)
            await connection.runAsync('DELETE FROM draft WHERE profile_id = ?', [profileId])
        },
      )
      return entry
    },

    /**
     * Changes the given fields and saves the entry as it was, in the same transaction. If nothing changed,
     * it creates no version. Marking a chat as replied is also an edit.
     */
    edit: (id: string, changes: Partial<EntryData>): Promise<Entry> =>
      inTransaction(connection, async () => {
        const entry = await byId(id)
        if (!entry) throw new Error('Nothing was saved: the entry no longer exists')

        const { id: _, profileId, createdAt, ...before } = entry
        const after = changeEntry(before, changes)
        if (sameData(before, after)) return entry

        await connection.runAsync(
          `INSERT INTO entry_version (id, entry_id, content, changed_at)
           VALUES (?, ?, ?, ?)`,
          [newId(), id, JSON.stringify(before), now().toISOString()],
        )
        await connection.runAsync(
          `UPDATE entry SET type = ?, date = ?, note = ?, role = ?, channel = ?, hours_out = ?,
             waiting = ?, replied_on = ?, support_id = ?
           WHERE id = ?`,
          [...valuesOf(after), id],
        )
        return { id, profileId, ...after, createdAt }
      }),

    /** The previous versions, from the most recent to the oldest. */
    async versions(id: string): Promise<EntryVersion[]> {
      const rows = await connection.getAllAsync<{
        id: string
        content: string
        changedAt: string
      }>(
        `SELECT id, content, changed_at AS changedAt
         FROM entry_version WHERE entry_id = ? ORDER BY changed_at DESC, rowid DESC`,
        [id],
      )
      return rows.map(({ content, ...version }) => ({
        ...version,
        data: JSON.parse(content) as EntryData,
      }))
    },

    /**
     * Immediately deletes the entry and its previous versions. What was removed goes back to the caller, who
     * can pass it to `restore`. Nothing stays in the database, not even marked as deleted.
     */
    remove: (id: string): Promise<RemovedEntry> =>
      inTransaction(connection, async () => {
        const entry = await connection.getFirstAsync<Record<string, SqlValue>>(
          'SELECT * FROM entry WHERE id = ?',
          [id],
        )
        if (!entry) throw new Error('Nothing was removed: the entry no longer exists')
        const versions = await connection.getAllAsync<Record<string, SqlValue>>(
          'SELECT * FROM entry_version WHERE entry_id = ? ORDER BY rowid',
          [id],
        )
        // The versions go with it, through the link between the tables.
        await connection.runAsync('DELETE FROM entry WHERE id = ?', [id])
        return { entry, versions }
      }),

    /** Undoes `remove`: the entry comes back with the same id, the same time and the same versions. */
    restore: ({ entry, versions }: RemovedEntry): Promise<void> =>
      inTransaction(connection, async () => {
        await insert(connection, 'entry', entry)
        for (const version of versions) await insert(connection, 'entry_version', version)
      }),
  }
}
