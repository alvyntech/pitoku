import { useTextos } from '@/features/region/RegionProvider'
import { ConviteDaSemana } from '@/features/weekly-review/WeeklyReviewInvite'
import { FolhaDoApoio } from './SupportSheet'
import { SecaoDoPlano, type AvisosDaSecao } from './PlanSection'
import { useApoios } from './useSupports'

export function SecaoApoios(avisos: AvisosDaSecao) {
  const { plan: plano } = useTextos()
  const apoios = useApoios()
  const cadastrados = Array.isArray(apoios.itens)
    ? apoios.itens.map(({ text: texto }) => texto)
    : []

  return (
    <>
      <SecaoDoPlano
        {...avisos}
        textos={plano.supports}
        lista={apoios}
        estaArquivado={({ archived: arquivado }) => arquivado}
        folha={({ item, ...folha }) => (
          <FolhaDoApoio apoio={item} cadastrados={cadastrados} {...folha} />
        )}
      />
      {/* Só com arquivados, ainda há semanas para rever. */}
      {cadastrados.length > 0 && <ConviteDaSemana />}
    </>
  )
}
