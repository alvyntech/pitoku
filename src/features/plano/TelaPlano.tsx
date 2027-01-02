import { useTextos } from '@/features/localidade/LocalidadeProvider'
import { TelaDeAba } from '@/features/navegacao/TelaDeAba'
import { SecaoApoios } from './SecaoApoios'
import { SecaoMetas } from './SecaoMetas'
import { useAvisosDoPlano } from './useAvisosDoPlano'

/** Uma seção por assunto. Cada uma cuida dos próprios dados e divide o rodapé com as outras. */
export function TelaPlano() {
  const { plan: plano } = useTextos()
  const { tentar, limparFalha, rodape } = useAvisosDoPlano()

  return (
    <TelaDeAba titulo={plano.titulo} rodape={rodape}>
      <SecaoMetas tentar={tentar} limparFalha={limparFalha} />
      <SecaoApoios tentar={tentar} limparFalha={limparFalha} />
    </TelaDeAba>
  )
}
