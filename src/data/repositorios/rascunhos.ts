import { lerRascunho, type Rascunho } from '@/domain/rascunho'
import { emTransacao, type Conexao } from '../banco/conexao'

/** O registro que ainda está sendo escrito. Para guardá-lo no diário, use `registros.criar`. */
export function repositorioDeRascunhos(conexao: Conexao) {
  return {
    async ler(perfilId: string): Promise<Rascunho | null> {
      const linha = await conexao.getFirstAsync<{ conteudo: string }>(
        'SELECT conteudo FROM rascunho WHERE perfil_id = ?',
        [perfilId],
      )
      return linha && lerRascunho(linha.conteudo)
    },

    /** Fica no lugar do anterior. */
    guardar: (perfilId: string, rascunho: Rascunho): Promise<void> =>
      emTransacao(conexao, async () => {
        await conexao.runAsync(
          `INSERT INTO rascunho (perfil_id, conteudo) VALUES (?, ?)
           ON CONFLICT (perfil_id) DO UPDATE SET conteudo = excluded.conteudo`,
          [perfilId, JSON.stringify(rascunho)],
        )
      }),

    /** Não ter o que apagar não é erro. */
    apagar: (perfilId: string): Promise<void> =>
      emTransacao(conexao, async () => {
        await conexao.runAsync('DELETE FROM rascunho WHERE perfil_id = ?', [perfilId])
      }),
  }
}
