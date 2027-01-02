import { prepareGoal, type GoalData, type Goal } from '@/domain/plan'
import { useRepositorios } from '@/features/banco/useRepositorios'
import { useListaDoPlano } from './useListaDoPlano'

/** As metas do perfil, com as arquivadas. */
export function useMetas() {
  const { metas: repositorio } = useRepositorios()
  const { perfilId, itens, lerDeNovo, acrescentar, trocar } = useListaDoPlano<Goal>(repositorio)

  return {
    itens,
    lerDeNovo,

    async criar(dados: GoalData) {
      acrescentar(await repositorio.criar(perfilId, dados))
    },

    async editar(id: string, dados: GoalData) {
      await repositorio.editar(id, dados)
      trocar(id, prepareGoal(dados))
    },

    /** `false` devolve a meta ao plano. */
    async arquivar(id: string, arquivada = true) {
      await repositorio.arquivar(id, arquivada)
      trocar(id, { archived: arquivada })
    },
  }
}
