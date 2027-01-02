import { prepareSupport, type Support, type SupportData } from '@/domain/plan'
import type { Connection } from '../database/connection'
import { writeOne, type Runtime } from './runtime'

type Row = Omit<Support, 'archived'> & { archived: number }

export function supportRepository(connection: Connection, { newId, now }: Runtime) {
  return {
    /** In creation order, including the archived ones. */
    async list(profileId: string): Promise<Support[]> {
      const rows = await connection.getAllAsync<Row>(
        `SELECT id, profile_id AS profileId, text, archived
         FROM support WHERE profile_id = ? ORDER BY created_at, rowid`,
        [profileId],
      )
      return rows.map((row) => ({ ...row, archived: row.archived === 1 }))
    },

    async create(profileId: string, data: SupportData): Promise<Support> {
      const support = {
        id: newId(),
        profileId,
        ...prepareSupport(data),
        archived: false,
      }
      await writeOne(
        connection,
        'INSERT INTO support (id, profile_id, text, created_at) VALUES (?, ?, ?, ?)',
        [support.id, profileId, support.text, now().toISOString()],
      )
      return support
    },

    async edit(id: string, data: SupportData): Promise<void> {
      const { text } = prepareSupport(data)
      await writeOne(connection, 'UPDATE support SET text = ? WHERE id = ?', [text, id])
    },

    /** `false` returns the support to the plan. Its reviews and entries do not change. */
    archive: (id: string, archived = true): Promise<void> =>
      writeOne(connection, 'UPDATE support SET archived = ? WHERE id = ?', [archived ? 1 : 0, id]),
  }
}
