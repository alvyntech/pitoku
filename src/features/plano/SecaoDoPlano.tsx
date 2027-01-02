import Archive from 'lucide-react-native/icons/archive'
import ArchiveRestore from 'lucide-react-native/icons/archive-restore'
import Pencil from 'lucide-react-native/icons/pencil'
import Plus from 'lucide-react-native/icons/plus'
import { useState, type ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'

import { Botao } from '@/design-system/Botao'
import { Cartao } from '@/design-system/Cartao'
import { MensagemDeErro } from '@/design-system/MensagemDeErro'
import { Texto } from '@/design-system/Texto'
import { ESPACO } from '@/design-system/tokens'
import type { Tentar } from './useAvisosDoPlano'

/** O que cada seção recebe da tela. */
export type AvisosDaSecao = {
  tentar: Tentar
  /** Chamado quando a folha guarda: ela mostra a própria falha e não passa por `attempt`. */
  limparFalha: () => void
}

type Textos = {
  titulo: string
  introducao: string
  naoLeu: string
  tentarDeNovo: string
  nomeDeTentarDeNovo: string
  adicionar: string
  editar: string
  nomeDeEditar: (item: string) => string
  arquivar: string
  nomeDeArquivar: (item: string) => string
  dicaDeArquivar: string
  avisoDeArquivar: string
  verArquivados: (n: number) => string
  esconderArquivados: string
  devolver: string
  nomeDeDevolver: (item: string) => string
}

type Props<Item, Dados> = AvisosDaSecao & {
  textos: Textos
  lista: {
    /** Nulo enquanto lê. */
    itens: Item[] | 'failure' | null
    lerDeNovo: () => void
    criar: (dados: Dados) => Promise<void>
    editar: (id: string, dados: Dados) => Promise<void>
    arquivar: (id: string, arquivado?: boolean) => Promise<void>
  }
  estaArquivado: (item: Item) => boolean
  /** O que o cartão mostra além da frase. */
  detalhe?: (item: Item) => ReactNode
  /** A folha de criar, ou de editar quando vem um item. */
  folha: (props: {
    item?: Item
    aoGuardar: (dados: Dados) => Promise<void>
    aoFechar: () => void
  }) => ReactNode
}

/** Uma lista do plano, com criar, editar, arquivar e devolver. Serve às metas e aos apoios. */
export function SecaoDoPlano<Item extends { id: string; text: string }, Dados>({
  textos,
  lista,
  estaArquivado,
  detalhe,
  folha,
  tentar,
  limparFalha,
}: Props<Item, Dados>) {
  const { itens, lerDeNovo, criar, editar, arquivar } = lista
  const [aberta, setAberta] = useState<Item | 'nova' | null>(null)
  const [verArquivados, setVerArquivados] = useState(false)

  if (itens === null) return null

  if (itens === 'failure') {
    return (
      <View style={estilos.secao}>
        <Texto variante="secao" cabecalho>
          {textos.titulo}
        </Texto>
        <MensagemDeErro texto={textos.naoLeu} />
        <Botao
          tipo="secundario"
          rotulo={textos.tentarDeNovo}
          nomeAcessivel={textos.nomeDeTentarDeNovo}
          aoTocar={lerDeNovo}
        />
      </View>
    )
  }

  const ativos = itens.filter((item) => !estaArquivado(item))
  const arquivados = itens.filter(estaArquivado)

  const cartao = (item: Item, acoes: ReactNode) => (
    <Cartao key={item.id}>
      <Texto variante="rotulo">{item.text}</Texto>
      {detalhe?.(item)}
      <View style={estilos.acoes}>{acoes}</View>
    </Cartao>
  )

  return (
    <View style={estilos.secao}>
      <Texto variante="secao" cabecalho>
        {textos.titulo}
      </Texto>
      <Texto cor="textoSecundario">{textos.introducao}</Texto>

      {ativos.map((item) =>
        cartao(
          item,
          <>
            <Botao
              tipo="texto"
              icone={Pencil}
              rotulo={textos.editar}
              nomeAcessivel={textos.nomeDeEditar(item.text)}
              aoTocar={() => setAberta(item)}
            />
            <Botao
              tipo="texto"
              icone={Archive}
              rotulo={textos.arquivar}
              nomeAcessivel={textos.nomeDeArquivar(item.text)}
              dica={textos.dicaDeArquivar}
              aoTocar={() =>
                void tentar(() => arquivar(item.id), {
                  mensagem: textos.avisoDeArquivar,
                  desfazer: () => arquivar(item.id, false),
                })
              }
            />
          </>,
        ),
      )}
      <Botao
        tipo="secundario"
        icone={Plus}
        rotulo={textos.adicionar}
        aoTocar={() => setAberta('nova')}
      />

      {arquivados.length > 0 && (
        <Botao
          tipo="texto"
          rotulo={
            verArquivados ? textos.esconderArquivados : textos.verArquivados(arquivados.length)
          }
          aoTocar={() => setVerArquivados(!verArquivados)}
        />
      )}
      {verArquivados &&
        arquivados.map((item) =>
          cartao(
            item,
            <Botao
              tipo="texto"
              icone={ArchiveRestore}
              rotulo={textos.devolver}
              nomeAcessivel={textos.nomeDeDevolver(item.text)}
              aoTocar={() => void tentar(() => arquivar(item.id, false))}
            />,
          ),
        )}

      {aberta !== null &&
        folha({
          item: aberta === 'nova' ? undefined : aberta,
          aoGuardar: async (dados) => {
            await (aberta === 'nova' ? criar(dados) : editar(aberta.id, dados))
            limparFalha()
          },
          aoFechar: () => setAberta(null),
        })}
    </View>
  )
}

const estilos = StyleSheet.create({
  secao: { gap: ESPACO.g },
  acoes: { flexDirection: 'row', flexWrap: 'wrap', gap: ESPACO.p },
})
