import { StyleSheet, View } from 'react-native'

import { Button } from '@/design-system/Button'
import { Card } from '@/design-system/Card'
import { OptionList } from '@/design-system/OptionList'
import { ErrorMessage } from '@/design-system/ErrorMessage'
import { AppText } from '@/design-system/AppText'
import { SPACE, MIN_TOUCH_SIZE } from '@/design-system/tokens'
import { ANSWERS, type Answer } from '@/domain/plan'
import type { ReviewItem } from '@/domain/review'
import { useTextos } from '@/features/localidade/LocalidadeProvider'

type Props = ReviewItem & {
  naoGuardou: boolean
  /** Nulo tira a resposta. */
  aoResponder: (resposta: Answer | null) => void
}

export function CartaoDoApoio({
  support: apoio,
  answer: resposta,
  naoGuardou,
  aoResponder,
}: Props) {
  const { weeklyReview: textos } = useTextos()

  // Sem resposta, um arquivado sairia da semana na hora, sem volta pela tela. Ele só pode ser corrigido.
  const situacao = apoio.archived ? textos.archived : resposta === null ? textos.unanswered : null

  return (
    <Card>
      <OptionList
        label={apoio.text}
        options={ANSWERS.map((valor) => ({ value: valor, label: textos.answers[valor] }))}
        selected={resposta}
        onSelect={aoResponder}
      />
      {naoGuardou && <ErrorMessage text={textos.saveFailed} />}
      {/* A linha tem a altura do botão: responder não empurra o próximo apoio sob o dedo. */}
      <View style={estilos.rodape}>
        {situacao === null ? (
          <Button
            variant="text"
            label={textos.clearAnswer}
            a11yLabel={textos.clearAnswerA11yLabel(apoio.text)}
            onPress={() => aoResponder(null)}
          />
        ) : (
          <AppText variant="label" color="textSecondary" style={estilos.situacao}>
            {situacao}
          </AppText>
        )}
      </View>
    </Card>
  )
}

const estilos = StyleSheet.create({
  rodape: { minHeight: MIN_TOUCH_SIZE, flexDirection: 'row', alignItems: 'center' },
  situacao: { flexShrink: 1, paddingVertical: SPACE.m, paddingHorizontal: SPACE.l },
})
