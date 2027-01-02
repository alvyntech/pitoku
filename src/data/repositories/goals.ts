import { prepareGoal, type Goal } from '@/domain/plan'
import type { Conexao } from '../database/connection'
import { escreverUma, type Origem } from './runtime'

type Linha = Omit<Goal, 'archived'> & { archived: number }
type Dados = Parameters<typeof prepareGoal>[0]

export function repositorioDeMetas(conexao: Conexao, { novoId, agora }: Origem) {
  return {
    /** Na ordem em que foram criadas, com as arquivadas. */
    async listar(perfilId: string): Promise<Goal[]> {
      const linhas = await conexao.getAllAsync<Linha>(
        `SELECT id, perfil_id AS profileId, texto AS text, criterio AS criterion, arquivada AS archived
         FROM meta WHERE perfil_id = ? ORDER BY criado_em, rowid`,
        [perfilId],
      )
      return linhas.map((linha) => ({ ...linha, archived: linha.archived === 1 }))
    },

    async criar(perfilId: string, dados: Dados): Promise<Goal> {
      const meta = { id: novoId(), profileId: perfilId, ...prepareGoal(dados), archived: false }
      await escreverUma(
        conexao,
        'INSERT INTO meta (id, perfil_id, texto, criterio, criado_em) VALUES (?, ?, ?, ?, ?)',
        [meta.id, perfilId, meta.text, meta.criterion, agora().toISOString()],
      )
      return meta
    },

    async editar(id: string, dados: Dados): Promise<void> {
      const { text: texto, criterion: criterio } = prepareGoal(dados)
      await escreverUma(conexao, 'UPDATE meta SET texto = ?, criterio = ? WHERE id = ?', [
        texto,
        criterio,
        id,
      ])
    },

    /** `false` devolve a meta ao plano. */
    arquivar: (id: string, arquivada = true): Promise<void> =>
      escreverUma(conexao, 'UPDATE meta SET arquivada = ? WHERE id = ?', [arquivada ? 1 : 0, id]),
  }
}
