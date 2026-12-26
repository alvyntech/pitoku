import { prepararApoio, type DadosDoApoio, type Apoio } from '@/domain/plano'
import { useRepositorios } from '@/features/banco/useRepositorios'
import { useListaDoPlano } from './useListaDoPlano'

/** Os apoios do perfil, com os arquivados. */
export function useApoios() {
  const { apoios: repositorio } = useRepositorios()
  const { perfilId, itens, lerDeNovo, acrescentar, trocar } = useListaDoPlano<Apoio>(repositorio)

  return {
    itens,
    lerDeNovo,

    async criar(dados: DadosDoApoio) {
      acrescentar(await repositorio.criar(perfilId, dados))
    },

    async editar(id: string, dados: DadosDoApoio) {
      await repositorio.editar(id, dados)
      trocar(id, prepararApoio(dados))
    },

    /** `false` devolve o apoio ao plano. */
    async arquivar(id: string, arquivado = true) {
      await repositorio.arquivar(id, arquivado)
      trocar(id, { arquivado })
    },
  }
}
