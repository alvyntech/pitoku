import { prepareGoal, type GoalData, type Goal } from '@/domain/plan'
import { useRepositories } from '@/features/database/useRepositories'
import { usePlanList } from './usePlanList'

/** The goals of the profile, including the archived ones. */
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

    /** `false` puts the goal back in the plan. */
    async archive(id: string, archived = true) {
      await repository.archive(id, archived)
      replace(id, { archived })
    },
  }
}
