import { parseDraft, type Draft } from '@/domain/draft'
import { inTransaction, type Connection } from '../database/connection'

/** O registro que ainda está sendo escrito. Para guardá-lo no diário, use `registros.criar`. */
export function draftRepository(connection: Connection) {
  return {
    async load(profileId: string): Promise<Draft | null> {
      const row = await connection.getFirstAsync<{ content: string }>(
        'SELECT content FROM draft WHERE profile_id = ?',
        [profileId],
      )
      return row && parseDraft(row.content)
    },

    /** Fica no lugar do anterior. */
    save: (profileId: string, draft: Draft): Promise<void> =>
      inTransaction(connection, async () => {
        await connection.runAsync(
          `INSERT INTO draft (profile_id, content) VALUES (?, ?)
           ON CONFLICT (profile_id) DO UPDATE SET content = excluded.content`,
          [profileId, JSON.stringify(draft)],
        )
      }),

    /** Não ter o que apagar não é erro. */
    remove: (profileId: string): Promise<void> =>
      inTransaction(connection, async () => {
        await connection.runAsync('DELETE FROM draft WHERE profile_id = ?', [profileId])
      }),
  }
}
