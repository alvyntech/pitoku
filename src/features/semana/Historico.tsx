import { useState } from 'react'
import { StyleSheet, View } from 'react-native'

import { Button } from '@/design-system/Button'
import { Card } from '@/design-system/Card'
import { AppText } from '@/design-system/AppText'
import { SPACE } from '@/design-system/tokens'
import type { IsoDate } from '@/domain/date'
import type { HistoryWeek } from '@/domain/review'
import { useTextos } from '@/features/localidade/LocalidadeProvider'

/** Uns dois meses por vez. */
const SEMANAS_POR_VEZ = 8

type Props = {
  semanas: HistoryWeek[]
  hoje: IsoDate
  aoRever: (semana: IsoDate) => void
}

/** Só as palavras que a família marcou, semana a semana. */
export function Historico({ semanas, hoje, aoRever }: Props) {
  const { weeklyReview: textos, dates: datas } = useTextos()
  const [quantas, setQuantas] = useState(SEMANAS_POR_VEZ)

  return (
    <View style={estilos.secao}>
      <AppText variant="section" header>
        {textos.history.title}
      </AppText>
      {semanas.slice(0, quantas).map(({ week: semana, items: itens }) => {
        const periodo = datas.week(semana, hoje)
        return (
          <Card key={semana}>
            <AppText variant="label" header>
              {periodo}
            </AppText>
            {itens.length === 0 && <AppText>{textos.unansweredWeek}</AppText>}
            {itens.map(({ support: apoio, answer: resposta }) => (
              <AppText key={apoio.id}>
                {textos.history.item(apoio.text, textos.answers[resposta])}
              </AppText>
            ))}
            <Button
              variant="text"
              label={textos.history.review}
              a11yLabel={textos.history.reviewA11yLabel(periodo)}
              onPress={() => aoRever(semana)}
            />
          </Card>
        )
      })}
      {semanas.length > quantas && (
        <Button
          variant="secondary"
          label={textos.history.showMore}
          onPress={() => setQuantas(quantas + SEMANAS_POR_VEZ)}
        />
      )}
    </View>
  )
}

const estilos = StyleSheet.create({ secao: { gap: SPACE.l } })
