import { prepareSupport, type SupportData, type Support } from '@/domain/plan'
import { useRepositorios } from '@/features/banco/useRepositorios'
import { useListaDoPlano } from './useListaDoPlano'

/** Os apoios do perfil, com os arquivados. */
export function useApoios() {
  const { supports: repositorio } = useRepositorios()
  const { perfilId, itens, lerDeNovo, acrescentar, trocar } = useListaDoPlano<Support>(repositorio)

  return {
    itens,
    lerDeNovo,

    async criar(dados: SupportData) {
      acrescentar(await repositorio.create(perfilId, dados))
    },

    async editar(id: string, dados: SupportData) {
      await repositorio.edit(id, dados)
      trocar(id, prepareSupport(dados))
    },

    /** `false` devolve o apoio ao plano. */
    async arquivar(id: string, arquivado = true) {
      await repositorio.archive(id, arquivado)
      trocar(id, { archived: arquivado })
    },
  }
}
