import { prepareProfile, type ProfileData, type Profile } from '@/domain/profile'
import type { Conexao } from '../database/connection'
import { escreverUma, type Origem } from './runtime'

export function repositorioDePerfis(conexao: Conexao, { novoId, agora }: Origem) {
  return {
    /** O perfil da v1, que mostra um só. Nulo antes das boas-vindas. */
    atual: () =>
      conexao.getFirstAsync<Profile>(
        `SELECT id, apelido AS nickname, ano_escolar AS grade, localidade AS region
         FROM perfil ORDER BY criado_em, rowid LIMIT 1`,
        [],
      ),

    async criar(dados: ProfileData): Promise<Profile> {
      const perfil = { id: novoId(), ...prepareProfile(dados) }
      await escreverUma(
        conexao,
        `INSERT INTO perfil (id, apelido, ano_escolar, localidade, criado_em)
         VALUES (?, ?, ?, ?, ?)`,
        [perfil.id, perfil.nickname, perfil.grade, perfil.region, agora().toISOString()],
      )
      return perfil
    },

    async editar(id: string, dados: ProfileData): Promise<Profile> {
      const perfil = { id, ...prepareProfile(dados) }
      await escreverUma(
        conexao,
        'UPDATE perfil SET apelido = ?, ano_escolar = ?, localidade = ? WHERE id = ?',
        [perfil.nickname, perfil.grade, perfil.region, id],
      )
      return perfil
    },
  }
}
