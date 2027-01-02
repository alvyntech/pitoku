import { prepareGoal, type Goal } from '@/domain/plan'
import type { Connection } from '../database/connection'
import { writeOne, type Runtime } from './runtime'

type Row = Omit<Goal, 'archived'> & { archived: number }
type Data = Parameters<typeof prepareGoal>[0]

export function goalRepository(connection: Connection, { newId, now }: Runtime) {
  return {
    /** In creation order, including the archived ones. */
    async list(profileId: string): Promise<Goal[]> {
      const rows = await connection.getAllAsync<Row>(
        `SELECT id, profile_id AS profileId, text, criterion, archived
         FROM goal WHERE profile_id = ? ORDER BY created_at, rowid`,
        [profileId],
      )
      return rows.map((row) => ({ ...row, archived: row.archived === 1 }))
    },

    async create(profileId: string, data: Data): Promise<Goal> {
      const goal = { id: newId(), profileId, ...prepareGoal(data), archived: false }
      await writeOne(
        connection,
        'INSERT INTO goal (id, profile_id, text, criterion, created_at) VALUES (?, ?, ?, ?, ?)',
        [goal.id, profileId, goal.text, goal.criterion, now().toISOString()],
      )
      return goal
    },

    async edit(id: string, data: Data): Promise<void> {
      const { text, criterion } = prepareGoal(data)
      await writeOne(connection, 'UPDATE goal SET text = ?, criterion = ? WHERE id = ?', [
        text,
        criterion,
        id,
      ])
    },

    /** `false` returns the goal to the plan. */
    archive: (id: string, archived = true): Promise<void> =>
      writeOne(connection, 'UPDATE goal SET archived = ? WHERE id = ?', [archived ? 1 : 0, id]),
  }
}
