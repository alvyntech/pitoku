import { useEffect, useState } from 'react'

import type { Support } from '@/domain/plan'
import { useRepositories } from '@/features/database/useRepositories'
import { useTexts } from '@/features/region/RegionProvider'
import { useProfile } from '@/features/profile/ProfileGate'
import { ChoiceField } from './ChoiceField'

type Props = { selected: string | null; onSelect: (id: string | null) => void }

/** Os apoios do plano. Sem nenhum, ou se não der para ler, o campo não aparece: ele é opcional. */
export function SupportField({ selected, onSelect }: Props) {
  const { id: profileId } = useProfile()
  const { supports: repository } = useRepositories()
  const { entry } = useTexts()
  const [supports, setSupports] = useState<Support[]>([])

  useEffect(() => {
    let mounted = true
    repository.list(profileId).then(
      (list) => mounted && setSupports(list),
      () => undefined,
    )
    return () => {
      mounted = false
    }
  }, [repository, profileId])

  // Um apoio arquivado depois de escolhido continua à vista no rascunho.
  const options = supports.filter(({ id, archived }) => !archived || id === selected)
  if (options.length === 0) return null

  return (
    <ChoiceField
      label={entry.support}
      options={options.map(({ id, text }) => ({ value: id, label: text }))}
      selected={selected}
      onSelect={onSelect}
    />
  )
}
