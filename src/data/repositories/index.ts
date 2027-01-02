import type { Conexao } from '../database/connection'
import { repositorioDeApoios } from './supports'
import { repositorioDeMetas } from './goals'
import type { Origem } from './runtime'
import { repositorioDePerfis } from './profiles'
import { repositorioDeRascunhos } from './drafts'
import { repositorioDeRegistros } from './entries'
import { repositorioDeRevisoes } from './reviews'

export type Repositorios = ReturnType<typeof criarRepositorios>

export function criarRepositorios(conexao: Conexao, origem: Origem) {
  return {
    perfis: repositorioDePerfis(conexao, origem),
    metas: repositorioDeMetas(conexao, origem),
    apoios: repositorioDeApoios(conexao, origem),
    rascunhos: repositorioDeRascunhos(conexao),
    registros: repositorioDeRegistros(conexao, origem),
    revisoes: repositorioDeRevisoes(conexao),
  }
}
