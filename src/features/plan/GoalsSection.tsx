import { useTextos } from '@/features/region/RegionProvider'
import { DetalheDaMeta } from './GoalDetails'
import { FolhaDaMeta } from './GoalSheet'
import { SecaoDoPlano, type AvisosDaSecao } from './PlanSection'
import { useMetas } from './useGoals'

export function SecaoMetas(avisos: AvisosDaSecao) {
  const { plan: plano } = useTextos()

  return (
    <SecaoDoPlano
      {...avisos}
      textos={plano.goals}
      lista={useMetas()}
      estaArquivado={({ archived: arquivada }) => arquivada}
      detalhe={(meta) => <DetalheDaMeta meta={meta} />}
      folha={({ item, ...folha }) => <FolhaDaMeta meta={item} {...folha} />}
    />
  )
}
