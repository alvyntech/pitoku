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
  /** Os dois dias entram no período. */
  from?: IsoDate
  to?: IsoDate
  /** Só os mais recentes. */
  limit?: number
}

/**
 * O que saiu do banco ao apagar: o registro e as versões, coluna por coluna. Existe só na memória,
 * para o Desfazer. Quem recebe não lê nem muda: devolve inteiro a `restore`, ou esquece.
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

/** Na ordem das colunas em `create` e em `edit`. */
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

/** Os nomes das colunas vêm do próprio banco, e nunca de fora. */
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

    /** Do mais recente para o mais antigo. */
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

      // No SQLite, um limite negativo é o mesmo que nenhum.
      const rows = await connection.getAllAsync<Row>(
        `${SELECT} WHERE ${conditions.join(' AND ')}
         ORDER BY date DESC, created_at DESC, rowid DESC LIMIT ?`,
        [...values, filter.limit ?? -1],
      )
      return rows.map(fromRow)
    },

    /** `exceptId` é o registro que está sendo editado: ele não repete a si mesmo. */
    async hasFullDay(profileId: string, date: IsoDate, exceptId = ''): Promise<boolean> {
      const row = await connection.getFirstAsync(
        `SELECT 1 FROM entry
         WHERE profile_id = ? AND type = 'full_day' AND date = ? AND id <> ?`,
        [profileId, date, exceptId],
      )
      return row !== null
    },

    /**
     * Com `fromDraft`, o rascunho sai do banco na mesma transação. Se o app fechar no meio, fica um
     * ou outro, e nunca os dois.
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
     * Muda os campos recebidos e guarda como o registro estava, na mesma transação. Se nada mudou,
     * não cria versão. Marcar uma conversa como respondida também é uma edição.
     */
    edit: (id: string, changes: Partial<EntryData>): Promise<Entry> =>
      inTransaction(connection, async () => {
        const entry = await byId(id)
        if (!entry) throw new Error('Nada foi guardado: o registro não existe mais')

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

    /** As versões anteriores, da mais recente para a mais antiga. */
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
     * Apaga na hora o registro e as versões anteriores dele. O que saiu volta para quem chamou, que
     * pode passar a `restore`. No banco não fica nada, nem marcado como apagado.
     */
    remove: (id: string): Promise<RemovedEntry> =>
      inTransaction(connection, async () => {
        const entry = await connection.getFirstAsync<Record<string, SqlValue>>(
          'SELECT * FROM entry WHERE id = ?',
          [id],
        )
        if (!entry) throw new Error('Nada foi apagado: o registro não existe mais')
        const versions = await connection.getAllAsync<Record<string, SqlValue>>(
          'SELECT * FROM entry_version WHERE entry_id = ? ORDER BY rowid',
          [id],
        )
        // As versões saem junto, pela ligação entre as tabelas.
        await connection.runAsync('DELETE FROM entry WHERE id = ?', [id])
        return { entry, versions }
      }),

    /** Desfaz `remove`: o registro volta com o mesmo id, a mesma hora e as mesmas versões. */
    restore: ({ entry, versions }: RemovedEntry): Promise<void> =>
      inTransaction(connection, async () => {
        await insert(connection, 'entry', entry)
        for (const version of versions) await insert(connection, 'entry_version', version)
      }),
  }
}
