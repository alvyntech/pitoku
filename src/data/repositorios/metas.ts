import { prepararMeta, type Meta } from '@/domain/plano'
import type { Conexao } from '../banco/conexao'
import { escreverUma, type Origem } from './origem'

type Linha = Omit<Meta, 'arquivada'> & { arquivada: number }
type Dados = Parameters<typeof prepararMeta>[0]

export function repositorioDeMetas(conexao: Conexao, { novoId, agora }: Origem) {
  return {
    /** Na ordem em que foram criadas, com as arquivadas. */
    async listar(perfilId: string): Promise<Meta[]> {
      const linhas = await conexao.getAllAsync<Linha>(
        `SELECT id, perfil_id AS perfilId, texto, criterio, arquivada
         FROM meta WHERE perfil_id = ? ORDER BY criado_em, rowid`,
        [perfilId],
      )
      return linhas.map((linha) => ({ ...linha, arquivada: linha.arquivada === 1 }))
    },

    async criar(perfilId: string, dados: Dados): Promise<Meta> {
      const meta = { id: novoId(), perfilId, ...prepararMeta(dados), arquivada: false }
      await escreverUma(
        conexao,
        'INSERT INTO meta (id, perfil_id, texto, criterio, criado_em) VALUES (?, ?, ?, ?, ?)',
        [meta.id, perfilId, meta.texto, meta.criterio, agora().toISOString()],
      )
      return meta
    },

    async editar(id: string, dados: Dados): Promise<void> {
      const { texto, criterio } = prepararMeta(dados)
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
