import { inicioDaSemana, type Data } from '@/domain/data'
import type { Resposta, RevisaoSemanal } from '@/domain/plano'
import { emTransacao, type Conexao } from '../banco/conexao'
import { escreverUma } from './origem'

/** Aceita qualquer dia da semana e guarda pela segunda-feira. */
export function repositorioDeRevisoes(conexao: Conexao) {
  return {
    /**
     * As respostas das semanas que tocam o período, com as de apoios arquivados. Para uma semana só,
     * passe o mesmo dia duas vezes.
     */
    listar: async (perfilId: string, de: Data, ate: Data): Promise<RevisaoSemanal[]> =>
      conexao.getAllAsync<RevisaoSemanal>(
        `SELECT r.apoio_id AS apoioId, r.semana, r.resposta
         FROM revisao_semanal r JOIN apoio a ON a.id = r.apoio_id
         WHERE a.perfil_id = ? AND r.semana BETWEEN ? AND ?
         ORDER BY r.semana DESC, a.criado_em, a.rowid`,
        [perfilId, inicioDaSemana(de), inicioDaSemana(ate)],
      ),

    /** Responder de novo troca a resposta da semana. */
    responder: async (apoioId: string, dia: Data, resposta: Resposta): Promise<void> =>
      escreverUma(
        conexao,
        `INSERT INTO revisao_semanal (apoio_id, semana, resposta) VALUES (?, ?, ?)
         ON CONFLICT (apoio_id, semana) DO UPDATE SET resposta = excluded.resposta`,
        [apoioId, inicioDaSemana(dia), resposta],
      ),

    /** Deixa a semana sem resposta. */
    limpar: async (apoioId: string, dia: Data): Promise<void> => {
      const semana = inicioDaSemana(dia)
      await emTransacao(conexao, () =>
        conexao.runAsync('DELETE FROM revisao_semanal WHERE apoio_id = ? AND semana = ?', [
          apoioId,
          semana,
        ]),
      )
    },
  }
}
