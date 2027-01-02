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
  const { weeklyReview: textos, datas } = useTextos()
  const [quantas, setQuantas] = useState(SEMANAS_POR_VEZ)

  return (
    <View style={estilos.secao}>
      <AppText variant="section" header>
        {textos.historico.titulo}
      </AppText>
      {semanas.slice(0, quantas).map(({ week: semana, items: itens }) => {
        const periodo = datas.semana(semana, hoje)
        return (
          <Card key={semana}>
            <AppText variant="label" header>
              {periodo}
            </AppText>
            {itens.length === 0 && <AppText>{textos.naoRespondida}</AppText>}
            {itens.map(({ support: apoio, answer: resposta }) => (
              <AppText key={apoio.id}>
                {textos.historico.item(apoio.text, textos.answers[resposta])}
              </AppText>
            ))}
            <Button
              variant="text"
              label={textos.historico.rever}
              a11yLabel={textos.historico.nomeDeRever(periodo)}
              onPress={() => aoRever(semana)}
            />
          </Card>
        )
      })}
      {semanas.length > quantas && (
        <Button
          variant="secondary"
          label={textos.historico.verMais}
          onPress={() => setQuantas(quantas + SEMANAS_POR_VEZ)}
        />
      )}
    </View>
  )
}

const estilos = StyleSheet.create({ secao: { gap: SPACE.l } })
