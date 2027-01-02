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
  const { meeting: reuniao } = useTextos()
  const cores = useColors()
  const [quantos, setQuantos] = useState(0)
  const { title: titulo, items: itens } = secao
  const textos = reuniao.items

  return (
    <Card>
      <AppText variant="label" header>
        {titulo}
      </AppText>
      <AppText color="textSecondary">{textos.count(itens.length)}</AppText>
      {itens.slice(0, quantos).map((item) => {
        const { id, text: texto, question: pergunta, hidden: escondido, edit: edicao } = item
        const daFolha = naPagina?.items.find((outro) => outro.id === id)
        return (
          <View key={id} style={[estilos.item, { borderColor: cores.separator }]}>
            <AppText color={escondido ? 'textSecondary' : 'text'}>{texto}</AppText>
            {pergunta !== null && <AppText color="textSecondary">{pergunta}</AppText>}
            {escondido && <Tag text={textos.hidden} />}
            {edicao === 'in_use' && <Tag text={textos.edited} />}
            {edicao === 'stale' && <Tag tone="waiting" text={textos.stale} />}
            {!escondido && !daFolha && <Tag text={textos.offPage} />}
            {!escondido && daFolha?.truncated && <Tag text={textos.truncated} />}
            <View style={estilos.acoes}>
              {escondido ? (
                <Button
                  variant="text"
                  label={textos.show}
                  a11yLabel={textos.showA11yLabel(texto)}
                  onPress={() => aoMostrar(id)}
                />
              ) : (
                <>
                  <Button
                    variant="text"
                    label={textos.edit}
                    a11yLabel={textos.editA11yLabel(texto)}
                    onPress={() => aoEditar(item)}
                  />
                  <Button
                    variant="text"
                    label={textos.hide}
                    a11yLabel={textos.hideA11yLabel(texto)}
                    onPress={() => aoEsconder(id)}
                  />
                </>
              )}
              {edicao === 'in_use' && (
                <Button
                  variant="text"
                  label={textos.revert}
                  a11yLabel={textos.revertA11yLabel(texto)}
                  onPress={() => aoVoltarAoOriginal(id)}
                />
              )}
              {edicao === 'stale' && (
                <Button
                  variant="text"
                  label={textos.checked}
                  a11yLabel={textos.checkedA11yLabel(texto)}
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
          label={textos.showMore}
          a11yLabel={textos.showMoreA11yLabel(titulo)}
          onPress={() => setQuantos(quantos + POR_VEZ)}
        />
      )}
      <Button
        variant={quantos > 0 ? 'text' : 'secondary'}
        label={quantos > 0 ? textos.collapse : textos.view}
        a11yLabel={quantos > 0 ? textos.collapseA11yLabel(titulo) : textos.viewA11yLabel(titulo)}
        onPress={() => setQuantos(quantos > 0 ? 0 : POR_VEZ)}
      />
    </Card>
  )
}

const estilos = StyleSheet.create({
  item: { borderTopWidth: 1, paddingTop: SPACE.m, gap: SPACE.s },
  acoes: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACE.s },
})
