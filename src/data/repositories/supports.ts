import { prepareSupport, type Support, type SupportData } from '@/domain/plan'
import type { Conexao } from '../database/connection'
import { escreverUma, type Origem } from './runtime'

type Linha = Omit<Support, 'archived'> & { archived: number }

export function repositorioDeApoios(conexao: Conexao, { novoId, agora }: Origem) {
  return {
    /** Na ordem em que foram criados, com os arquivados. */
    async listar(perfilId: string): Promise<Support[]> {
      const linhas = await conexao.getAllAsync<Linha>(
        `SELECT id, perfil_id AS profileId, texto AS text, arquivado AS archived
         FROM apoio WHERE perfil_id = ? ORDER BY criado_em, rowid`,
        [perfilId],
      )
      return linhas.map((linha) => ({ ...linha, archived: linha.archived === 1 }))
    },

    async criar(perfilId: string, dados: SupportData): Promise<Support> {
      const apoio = { id: novoId(), profileId: perfilId, ...prepareSupport(dados), archived: false }
      await escreverUma(
        conexao,
        'INSERT INTO apoio (id, perfil_id, texto, criado_em) VALUES (?, ?, ?, ?)',
        [apoio.id, perfilId, apoio.text, agora().toISOString()],
      )
      return apoio
    },

    async editar(id: string, dados: SupportData): Promise<void> {
      const { text: texto } = prepareSupport(dados)
      await escreverUma(conexao, 'UPDATE apoio SET texto = ? WHERE id = ?', [texto, id])
    },

    /** `false` devolve o apoio ao plano. As revisões e os registros dele não mudam. */
    arquivar: (id: string, arquivado = true): Promise<void> =>
      escreverUma(conexao, 'UPDATE apoio SET arquivado = ? WHERE id = ?', [arquivado ? 1 : 0, id]),
  }
}
