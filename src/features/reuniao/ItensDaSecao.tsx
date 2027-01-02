import { useState } from 'react'
import { StyleSheet, View } from 'react-native'

import { Button } from '@/design-system/Button'
import { Card } from '@/design-system/Card'
import { Tag } from '@/design-system/Tag'
import { AppText } from '@/design-system/AppText'
import { SPACE } from '@/design-system/tokens'
import { useColors } from '@/design-system/useColors'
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
  const cores = useColors()
  const [quantos, setQuantos] = useState(0)
  const { title: titulo, items: itens } = secao
  const textos = reuniao.itens

  return (
    <Card>
      <AppText variant="label" header>
        {titulo}
      </AppText>
      <AppText color="textSecondary">{textos.quantos(itens.length)}</AppText>
      {itens.slice(0, quantos).map((item) => {
        const { id, text: texto, question: pergunta, hidden: escondido, edit: edicao } = item
        const daFolha = naPagina?.items.find((outro) => outro.id === id)
        return (
          <View key={id} style={[estilos.item, { borderColor: cores.separator }]}>
            <AppText color={escondido ? 'textSecondary' : 'text'}>{texto}</AppText>
            {pergunta !== null && <AppText color="textSecondary">{pergunta}</AppText>}
            {escondido && <Tag text={textos.escondido} />}
            {edicao === 'in_use' && <Tag text={textos.editado} />}
            {edicao === 'stale' && <Tag tone="waiting" text={textos.antiga} />}
            {!escondido && !daFolha && <Tag text={textos.foraDaPagina} />}
            {!escondido && daFolha?.truncated && <Tag text={textos.emParte} />}
            <View style={estilos.acoes}>
              {escondido ? (
                <Button
                  variant="text"
                  label={textos.mostrar}
                  a11yLabel={textos.nomeDeMostrar(texto)}
                  onPress={() => aoMostrar(id)}
                />
              ) : (
                <>
                  <Button
                    variant="text"
                    label={textos.editar}
                    a11yLabel={textos.nomeDeEditar(texto)}
                    onPress={() => aoEditar(item)}
                  />
                  <Button
                    variant="text"
                    label={textos.esconder}
                    a11yLabel={textos.nomeDeEsconder(texto)}
                    onPress={() => aoEsconder(id)}
                  />
                </>
              )}
              {edicao === 'in_use' && (
                <Button
                  variant="text"
                  label={textos.voltarAoOriginal}
                  a11yLabel={textos.nomeDeVoltarAoOriginal(texto)}
                  onPress={() => aoVoltarAoOriginal(id)}
                />
              )}
              {edicao === 'stale' && (
                <Button
                  variant="text"
                  label={textos.conferido}
                  a11yLabel={textos.nomeDeConferido(texto)}
                  onPress={() => aoVoltarAoOriginal(id)}
                />
              )}
            </View>
          </View>
        )
      })}
      {quantos > 0 && quantos < itens.length && (
        <Button
          variant="secondary"
          label={textos.verMais}
          a11yLabel={textos.nomeDeVerMais(titulo)}
          onPress={() => setQuantos(quantos + POR_VEZ)}
        />
      )}
      <Button
        variant={quantos > 0 ? 'text' : 'secondary'}
        label={quantos > 0 ? textos.recolher : textos.ver}
        a11yLabel={quantos > 0 ? textos.nomeDeRecolher(titulo) : textos.nomeDeVer(titulo)}
        onPress={() => setQuantos(quantos > 0 ? 0 : POR_VEZ)}
      />
    </Card>
  )
}

const estilos = StyleSheet.create({
  item: { borderTopWidth: 1, paddingTop: SPACE.m, gap: SPACE.s },
  acoes: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACE.s },
})
