import { prepareGoal, type GoalData, type Goal } from '@/domain/plan'
import { useRepositories } from '@/features/database/useRepositories'
import { usePlanList } from './usePlanList'

/** As metas do perfil, com as arquivadas. */
export function useGoals() {
  const { goals: repository } = useRepositories()
  const { profileId, items, reload, add, replace } = usePlanList<Goal>(repository)

  return {
    items,
    reload,

    async create(data: GoalData) {
      add(await repository.create(profileId, data))
    },

    async edit(id: string, data: GoalData) {
      await repository.edit(id, data)
      replace(id, prepareGoal(data))
    },

    /** `false` devolve a meta ao plano. */
    async archive(id: string, archived = true) {
      await repository.archive(id, archived)
      replace(id, { archived })
    },
  }
}
