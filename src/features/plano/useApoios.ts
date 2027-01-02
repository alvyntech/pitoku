import { prepareSupport, type SupportData, type Support } from '@/domain/plan'
import { useRepositorios } from '@/features/banco/useRepositorios'
import { useListaDoPlano } from './useListaDoPlano'

/** Os apoios do perfil, com os arquivados. */
export function useApoios() {
  const { apoios: repositorio } = useRepositorios()
  const { perfilId, itens, lerDeNovo, acrescentar, trocar } = useListaDoPlano<Support>(repositorio)

  return {
    itens,
    lerDeNovo,

    async criar(dados: SupportData) {
      acrescentar(await repositorio.criar(perfilId, dados))
    },

    async editar(id: string, dados: SupportData) {
      await repositorio.editar(id, dados)
      trocar(id, prepareSupport(dados))
    },

    /** `false` devolve o apoio ao plano. */
    async arquivar(id: string, arquivado = true) {
      await repositorio.arquivar(id, arquivado)
      trocar(id, { archived: arquivado })
    },
  }
}
