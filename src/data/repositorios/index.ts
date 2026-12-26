import type { Conexao } from '../banco/conexao'
import { repositorioDeApoios } from './apoios'
import { repositorioDeMetas } from './metas'
import type { Origem } from './origem'
import { repositorioDePerfis } from './perfis'
import { repositorioDeRascunhos } from './rascunhos'
import { repositorioDeRegistros } from './registros'
import { repositorioDeRevisoes } from './revisoes'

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
