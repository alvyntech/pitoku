import { startOfWeek, type IsoDate } from '@/domain/date'
import type { Answer, WeeklyReview } from '@/domain/plan'
import { emTransacao, type Conexao } from '../database/connection'
import { escreverUma } from './runtime'

/** Aceita qualquer dia da semana e guarda pela segunda-feira. */
export function repositorioDeRevisoes(conexao: Conexao) {
  return {
    /**
     * As respostas das semanas que tocam o período, com as de apoios arquivados. Para uma semana só,
     * passe o mesmo dia duas vezes.
     */
    listar: async (perfilId: string, de: IsoDate, ate: IsoDate): Promise<WeeklyReview[]> =>
      conexao.getAllAsync<WeeklyReview>(
        `SELECT r.apoio_id AS supportId, r.semana AS week, r.resposta AS answer
         FROM revisao_semanal r JOIN apoio a ON a.id = r.apoio_id
         WHERE a.perfil_id = ? AND r.semana BETWEEN ? AND ?
         ORDER BY r.semana DESC, a.criado_em, a.rowid`,
        [perfilId, startOfWeek(de), startOfWeek(ate)],
      ),

    /** Responder de novo troca a resposta da semana. */
    responder: async (apoioId: string, dia: IsoDate, resposta: Answer): Promise<void> =>
      escreverUma(
        conexao,
        `INSERT INTO revisao_semanal (apoio_id, semana, resposta) VALUES (?, ?, ?)
         ON CONFLICT (apoio_id, semana) DO UPDATE SET resposta = excluded.resposta`,
        [apoioId, startOfWeek(dia), resposta],
      ),

    /** Deixa a semana sem resposta. */
    limpar: async (apoioId: string, dia: IsoDate): Promise<void> => {
      const semana = startOfWeek(dia)
      await emTransacao(conexao, () =>
        conexao.runAsync('DELETE FROM revisao_semanal WHERE apoio_id = ? AND semana = ?', [
          apoioId,
          semana,
        ]),
      )
    },
  }
}
