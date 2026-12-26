import Archive from 'lucide-react-native/icons/archive'
import ArchiveRestore from 'lucide-react-native/icons/archive-restore'
import Pencil from 'lucide-react-native/icons/pencil'
import Plus from 'lucide-react-native/icons/plus'
import { useState } from 'react'
import { StyleSheet, View } from 'react-native'

import { Botao } from '@/design-system/Botao'
import { MensagemDeErro } from '@/design-system/MensagemDeErro'
import { Texto } from '@/design-system/Texto'
import { ESPACO } from '@/design-system/tokens'
import type { Meta } from '@/domain/plano'
import { useTextos } from '@/features/localidade/LocalidadeProvider'
import { CartaoDaMeta } from './CartaoDaMeta'
import { FolhaDaMeta } from './FolhaDaMeta'
import type { Tentar } from './useAvisosDoPlano'
import { useMetas } from './useMetas'

type Props = {
  tentar: Tentar
  /** Chame quando a folha guardar: ela mostra a própria falha e não passa por `tentar`. */
  limparFalha: () => void
}

export function SecaoMetas({ tentar, limparFalha }: Props) {
  const textos = useTextos().plano.metas
  const { metas, lerDeNovo, criar, editar, arquivar } = useMetas()
  const [folha, setFolha] = useState<Meta | 'nova' | null>(null)
  const [verArquivadas, setVerArquivadas] = useState(false)

  if (metas === null) return null

  if (metas === 'falha') {
    return (
      <View style={estilos.secao}>
        <Texto variante="secao" cabecalho>
          {textos.titulo}
        </Texto>
        <MensagemDeErro texto={textos.naoLeu} />
        <Botao tipo="secundario" rotulo={textos.tentarDeNovo} aoTocar={lerDeNovo} />
      </View>
    )
  }

  const ativas = metas.filter(({ arquivada }) => !arquivada)
  const arquivadas = metas.filter(({ arquivada }) => arquivada)

  return (
    <View style={estilos.secao}>
      <Texto variante="secao" cabecalho>
        {textos.titulo}
      </Texto>
      <Texto cor="textoSecundario">{textos.sugestao}</Texto>

      {ativas.map((meta) => (
        <CartaoDaMeta key={meta.id} meta={meta}>
          <Botao
            tipo="texto"
            icone={Pencil}
            rotulo={textos.editar}
            nomeAcessivel={textos.nomeDeEditar(meta.texto)}
            aoTocar={() => setFolha(meta)}
          />
          <Botao
            tipo="texto"
            icone={Archive}
            rotulo={textos.arquivar}
            nomeAcessivel={textos.nomeDeArquivar(meta.texto)}
            dica={textos.dicaDeArquivar}
            aoTocar={() =>
              void tentar(() => arquivar(meta.id), {
                mensagem: textos.arquivada,
                desfazer: () => arquivar(meta.id, false),
              })
            }
          />
        </CartaoDaMeta>
      ))}
      <Botao
        tipo="secundario"
        icone={Plus}
        rotulo={textos.adicionar}
        aoTocar={() => setFolha('nova')}
      />

      {arquivadas.length > 0 && (
        <Botao
          tipo="texto"
          rotulo={
            verArquivadas ? textos.esconderArquivadas : textos.verArquivadas(arquivadas.length)
          }
          aoTocar={() => setVerArquivadas(!verArquivadas)}
        />
      )}
      {verArquivadas &&
        arquivadas.map((meta) => (
          <CartaoDaMeta key={meta.id} meta={meta}>
            <Botao
              tipo="texto"
              icone={ArchiveRestore}
              rotulo={textos.devolver}
              nomeAcessivel={textos.nomeDeDevolver(meta.texto)}
              aoTocar={() => void tentar(() => arquivar(meta.id, false))}
            />
          </CartaoDaMeta>
        ))}

      {folha !== null && (
        <FolhaDaMeta
          meta={folha === 'nova' ? undefined : folha}
          aoGuardar={async (dados) => {
            await (folha === 'nova' ? criar(dados) : editar(folha.id, dados))
            limparFalha()
          }}
          aoFechar={() => setFolha(null)}
        />
      )}
    </View>
  )
}

const estilos = StyleSheet.create({
  secao: { gap: ESPACO.g },
})
