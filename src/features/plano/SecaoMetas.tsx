import { useTextos } from '@/features/localidade/LocalidadeProvider'
import { DetalheDaMeta } from './DetalheDaMeta'
import { FolhaDaMeta } from './FolhaDaMeta'
import { SecaoDoPlano, type AvisosDaSecao } from './SecaoDoPlano'
import { useMetas } from './useMetas'

export function SecaoMetas(avisos: AvisosDaSecao) {
  const { plano } = useTextos()

  return (
    <SecaoDoPlano
      {...avisos}
      textos={plano.metas}
      lista={useMetas()}
      estaArquivado={({ arquivada }) => arquivada}
      detalhe={(meta) => <DetalheDaMeta meta={meta} />}
      folha={({ item, ...folha }) => <FolhaDaMeta meta={item} {...folha} />}
    />
  )
}
