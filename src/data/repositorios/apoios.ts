import { prepararApoio, type Apoio, type DadosDoApoio } from '@/domain/plano'
import type { Conexao } from '../banco/conexao'
import { escreverUma, type Origem } from './origem'

type Linha = Omit<Apoio, 'arquivado'> & { arquivado: number }

export function repositorioDeApoios(conexao: Conexao, { novoId, agora }: Origem) {
  return {
    /** Na ordem em que foram criados, com os arquivados. */
    async listar(perfilId: string): Promise<Apoio[]> {
      const linhas = await conexao.getAllAsync<Linha>(
        `SELECT id, perfil_id AS perfilId, texto, arquivado
         FROM apoio WHERE perfil_id = ? ORDER BY criado_em, rowid`,
        [perfilId],
      )
      return linhas.map((linha) => ({ ...linha, arquivado: linha.arquivado === 1 }))
    },

    async criar(perfilId: string, dados: DadosDoApoio): Promise<Apoio> {
      const apoio = { id: novoId(), perfilId, ...prepararApoio(dados), arquivado: false }
      await escreverUma(
        conexao,
        'INSERT INTO apoio (id, perfil_id, texto, criado_em) VALUES (?, ?, ?, ?)',
        [apoio.id, perfilId, apoio.texto, agora().toISOString()],
      )
      return apoio
    },

    async editar(id: string, dados: DadosDoApoio): Promise<void> {
      const { texto } = prepararApoio(dados)
      await escreverUma(conexao, 'UPDATE apoio SET texto = ? WHERE id = ?', [texto, id])
    },

    /** `false` devolve o apoio ao plano. As revisões e os registros dele não mudam. */
    arquivar: (id: string, arquivado = true): Promise<void> =>
      escreverUma(conexao, 'UPDATE apoio SET arquivado = ? WHERE id = ?', [arquivado ? 1 : 0, id]),
  }
}
