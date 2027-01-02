import { prepareGoal, type GoalData, type Goal } from '@/domain/plan'
import { useRepositorios } from '@/features/database/useRepositories'
import { useListaDoPlano } from './usePlanList'

/** As metas do perfil, com as arquivadas. */
export function useMetas() {
  const { goals: repositorio } = useRepositorios()
  const { perfilId, itens, lerDeNovo, acrescentar, trocar } = useListaDoPlano<Goal>(repositorio)

  return {
    itens,
    lerDeNovo,

    async criar(dados: GoalData) {
      acrescentar(await repositorio.create(perfilId, dados))
    },

    async editar(id: string, dados: GoalData) {
      await repositorio.edit(id, dados)
      trocar(id, prepareGoal(dados))
    },

    /** `false` devolve a meta ao plano. */
    async arquivar(id: string, arquivada = true) {
      await repositorio.archive(id, arquivada)
      trocar(id, { archived: arquivada })
    },
  }
}
