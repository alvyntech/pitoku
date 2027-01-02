import { prepararPerfil, type DadosDoPerfil, type Perfil } from '@/domain/profile'
import type { Conexao } from '../banco/conexao'
import { escreverUma, type Origem } from './origem'

export function repositorioDePerfis(conexao: Conexao, { novoId, agora }: Origem) {
  return {
    /** O perfil da v1, que mostra um só. Nulo antes das boas-vindas. */
    atual: () =>
      conexao.getFirstAsync<Perfil>(
        `SELECT id, apelido, ano_escolar AS anoEscolar, localidade
         FROM perfil ORDER BY criado_em, rowid LIMIT 1`,
        [],
      ),

    async criar(dados: DadosDoPerfil): Promise<Perfil> {
      const perfil = { id: novoId(), ...prepararPerfil(dados) }
      await escreverUma(
        conexao,
        `INSERT INTO perfil (id, apelido, ano_escolar, localidade, criado_em)
         VALUES (?, ?, ?, ?, ?)`,
        [perfil.id, perfil.apelido, perfil.anoEscolar, perfil.localidade, agora().toISOString()],
      )
      return perfil
    },

    async editar(id: string, dados: DadosDoPerfil): Promise<Perfil> {
      const perfil = { id, ...prepararPerfil(dados) }
      await escreverUma(
        conexao,
        'UPDATE perfil SET apelido = ?, ano_escolar = ?, localidade = ? WHERE id = ?',
        [perfil.apelido, perfil.anoEscolar, perfil.localidade, id],
      )
      return perfil
    },
  }
}
