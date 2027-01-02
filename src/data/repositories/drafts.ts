import { parseDraft, type Draft } from '@/domain/draft'
import { inTransaction, type Connection } from '../database/connection'

/** The entry still being written. To save it in the diary, use `entries.create`. */
export function draftRepository(connection: Connection) {
  return {
    async load(profileId: string): Promise<Draft | null> {
      const row = await connection.getFirstAsync<{ content: string }>(
        'SELECT content FROM draft WHERE profile_id = ?',
        [profileId],
      )
      return row && parseDraft(row.content)
    },

    /** Replaces the previous one. */
    save: (profileId: string, draft: Draft): Promise<void> =>
      inTransaction(connection, async () => {
        await connection.runAsync(
          `INSERT INTO draft (profile_id, content) VALUES (?, ?)
           ON CONFLICT (profile_id) DO UPDATE SET content = excluded.content`,
          [profileId, JSON.stringify(draft)],
        )
      }),

    /** Having nothing to remove is not an error. */
    remove: (profileId: string): Promise<void> =>
      inTransaction(connection, async () => {
        await connection.runAsync('DELETE FROM draft WHERE profile_id = ?', [profileId])
      }),
  }
}
