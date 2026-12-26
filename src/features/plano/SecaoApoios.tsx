import { useTextos } from '@/features/localidade/LocalidadeProvider'
import { ConviteDaSemana } from '@/features/semana/ConviteDaSemana'
import { FolhaDoApoio } from './FolhaDoApoio'
import { SecaoDoPlano, type AvisosDaSecao } from './SecaoDoPlano'
import { useApoios } from './useApoios'

export function SecaoApoios(avisos: AvisosDaSecao) {
  const { plano } = useTextos()
  const apoios = useApoios()
  const cadastrados = Array.isArray(apoios.itens) ? apoios.itens.map(({ texto }) => texto) : []

  return (
    <>
      <SecaoDoPlano
        {...avisos}
        textos={plano.apoios}
        lista={apoios}
        estaArquivado={({ arquivado }) => arquivado}
        folha={({ item, ...folha }) => (
          <FolhaDoApoio apoio={item} cadastrados={cadastrados} {...folha} />
        )}
      />
      {/* Só com arquivados, ainda há semanas para rever. */}
      {cadastrados.length > 0 && <ConviteDaSemana />}
    </>
  )
}
