import { prepareSupport, type SupportData, type Support } from '@/domain/plan'
import { useRepositories } from '@/features/database/useRepositories'
import { usePlanList } from './usePlanList'

/** Os apoios do perfil, com os arquivados. */
export function useSupports() {
  const { supports: repository } = useRepositories()
  const { profileId, items, reload, add, replace } = usePlanList<Support>(repository)

  return {
    items,
    reload,

    async create(data: SupportData) {
      add(await repository.create(profileId, data))
    },

    async edit(id: string, data: SupportData) {
      await repository.edit(id, data)
      replace(id, prepareSupport(data))
    },

    /** `false` devolve o apoio ao plano. */
    async archive(id: string, archived = true) {
      await repository.archive(id, archived)
      replace(id, { archived })
    },
  }
}
