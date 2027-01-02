import { useState } from 'react'
import { StyleSheet, View } from 'react-native'

import { Botao } from '@/design-system/Botao'
import { Cartao } from '@/design-system/Cartao'
import { Etiqueta } from '@/design-system/Etiqueta'
import { Texto } from '@/design-system/Texto'
import { ESPACO } from '@/design-system/tokens'
import { useCores } from '@/design-system/useCores'
import type { AdjustedItem, AdjustedSummary } from '@/domain/summary-adjustments'
import type { PageSection } from '@/domain/summary-page'
import { useTextos } from '@/features/localidade/LocalidadeProvider'

/** Um período longo pode ter centenas de itens. */
const POR_VEZ = 10

type Props = {
  secao: AdjustedSummary['sections'][number]
  /** A mesma seção na folha. Não existe quando todos os itens foram escondidos. */
  naPagina: PageSection | undefined
  aoEditar: (item: AdjustedItem) => void
  aoEsconder: (id: string) => void
  aoMostrar: (id: string) => void
  aoVoltarAoOriginal: (id: string) => void
}

export function ItensDaSecao({
  secao,
  naPagina,
  aoEditar,
  aoEsconder,
  aoMostrar,
  aoVoltarAoOriginal,
}: Props) {
  const { reuniao } = useTextos()
  const cores = useCores()
  const [quantos, setQuantos] = useState(0)
  const { title: titulo, items: itens } = secao
  const textos = reuniao.itens

  return (
    <Cartao>
      <Texto variante="rotulo" cabecalho>
        {titulo}
      </Texto>
      <Texto cor="textoSecundario">{textos.quantos(itens.length)}</Texto>
      {itens.slice(0, quantos).map((item) => {
        const { id, text: texto, question: pergunta, hidden: escondido, edit: edicao } = item
        const daFolha = naPagina?.items.find((outro) => outro.id === id)
        return (
          <View key={id} style={[estilos.item, { borderColor: cores.linha }]}>
            <Texto cor={escondido ? 'textoSecundario' : 'texto'}>{texto}</Texto>
            {pergunta !== null && <Texto cor="textoSecundario">{pergunta}</Texto>}
            {escondido && <Etiqueta texto={textos.escondido} />}
            {edicao === 'in_use' && <Etiqueta texto={textos.editado} />}
            {edicao === 'stale' && <Etiqueta tom="aguardando" texto={textos.antiga} />}
            {!escondido && !daFolha && <Etiqueta texto={textos.foraDaPagina} />}
            {!escondido && daFolha?.truncated && <Etiqueta texto={textos.emParte} />}
            <View style={estilos.acoes}>
              {escondido ? (
                <Botao
                  tipo="texto"
                  rotulo={textos.mostrar}
                  nomeAcessivel={textos.nomeDeMostrar(texto)}
                  aoTocar={() => aoMostrar(id)}
                />
              ) : (
                <>
                  <Botao
                    tipo="texto"
                    rotulo={textos.editar}
                    nomeAcessivel={textos.nomeDeEditar(texto)}
                    aoTocar={() => aoEditar(item)}
                  />
                  <Botao
                    tipo="texto"
                    rotulo={textos.esconder}
                    nomeAcessivel={textos.nomeDeEsconder(texto)}
                    aoTocar={() => aoEsconder(id)}
                  />
                </>
              )}
              {edicao === 'in_use' && (
                <Botao
                  tipo="texto"
                  rotulo={textos.voltarAoOriginal}
                  nomeAcessivel={textos.nomeDeVoltarAoOriginal(texto)}
                  aoTocar={() => aoVoltarAoOriginal(id)}
                />
              )}
              {edicao === 'stale' && (
                <Botao
                  tipo="texto"
                  rotulo={textos.conferido}
                  nomeAcessivel={textos.nomeDeConferido(texto)}
                  aoTocar={() => aoVoltarAoOriginal(id)}
                />
              )}
            </View>
          </View>
        )
      })}
      {quantos > 0 && quantos < itens.length && (
        <Botao
          tipo="secundario"
          rotulo={textos.verMais}
          nomeAcessivel={textos.nomeDeVerMais(titulo)}
          aoTocar={() => setQuantos(quantos + POR_VEZ)}
        />
      )}
      <Botao
        tipo={quantos > 0 ? 'texto' : 'secundario'}
        rotulo={quantos > 0 ? textos.recolher : textos.ver}
        nomeAcessivel={quantos > 0 ? textos.nomeDeRecolher(titulo) : textos.nomeDeVer(titulo)}
        aoTocar={() => setQuantos(quantos > 0 ? 0 : POR_VEZ)}
      />
    </Cartao>
  )
}

const estilos = StyleSheet.create({
  item: { borderTopWidth: 1, paddingTop: ESPACO.m, gap: ESPACO.p },
  acoes: { flexDirection: 'row', flexWrap: 'wrap', gap: ESPACO.p },
})
