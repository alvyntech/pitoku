import { useTextos } from '@/features/region/RegionProvider'
import { TelaDeAba } from '@/features/navigation/TabScreen'
import { SecaoApoios } from './SupportsSection'
import { SecaoMetas } from './GoalsSection'
import { useAvisosDoPlano } from './usePlanNotices'

/** Uma seção por assunto. Cada uma cuida dos próprios dados e divide o rodapé com as outras. */
export function TelaPlano() {
  const { plan: plano } = useTextos()
  const { tentar, limparFalha, rodape } = useAvisosDoPlano()

  return (
    <TelaDeAba titulo={plano.title} rodape={rodape}>
      <SecaoMetas tentar={tentar} limparFalha={limparFalha} />
      <SecaoApoios tentar={tentar} limparFalha={limparFalha} />
    </TelaDeAba>
  )
}
