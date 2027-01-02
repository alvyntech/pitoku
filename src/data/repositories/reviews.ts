import { startOfWeek, type IsoDate } from '@/domain/date'
import type { Answer, WeeklyReview } from '@/domain/plan'
import { inTransaction, type Connection } from '../database/connection'
import { writeOne } from './runtime'

/** Aceita qualquer dia da semana e guarda pela segunda-feira. */
export function reviewRepository(connection: Connection) {
  return {
    /**
     * As respostas das semanas que tocam o período, com as de apoios arquivados. Para uma semana só,
     * passe o mesmo dia duas vezes.
     */
    list: async (profileId: string, from: IsoDate, to: IsoDate): Promise<WeeklyReview[]> =>
      connection.getAllAsync<WeeklyReview>(
        `SELECT r.support_id AS supportId, r.week, r.answer
         FROM weekly_review r JOIN support a ON a.id = r.support_id
         WHERE a.profile_id = ? AND r.week BETWEEN ? AND ?
         ORDER BY r.week DESC, a.created_at, a.rowid`,
        [profileId, startOfWeek(from), startOfWeek(to)],
      ),

    /** Responder de novo troca a resposta da semana. */
    answer: async (supportId: string, day: IsoDate, answer: Answer): Promise<void> =>
      writeOne(
        connection,
        `INSERT INTO weekly_review (support_id, week, answer) VALUES (?, ?, ?)
         ON CONFLICT (support_id, week) DO UPDATE SET answer = excluded.answer`,
        [supportId, startOfWeek(day), answer],
      ),

    /** Deixa a semana sem resposta. */
    clear: async (supportId: string, day: IsoDate): Promise<void> => {
      const week = startOfWeek(day)
      await inTransaction(connection, () =>
        connection.runAsync('DELETE FROM weekly_review WHERE support_id = ? AND week = ?', [
          supportId,
          week,
        ]),
      )
    },
  }
}
