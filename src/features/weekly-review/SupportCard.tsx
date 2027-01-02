import { StyleSheet, View } from 'react-native'

import { Button } from '@/design-system/Button'
import { Card } from '@/design-system/Card'
import { OptionList } from '@/design-system/OptionList'
import { ErrorMessage } from '@/design-system/ErrorMessage'
import { AppText } from '@/design-system/AppText'
import { SPACE, MIN_TOUCH_SIZE } from '@/design-system/tokens'
import { ANSWERS, type Answer } from '@/domain/plan'
import type { ReviewItem } from '@/domain/review'
import { useTexts } from '@/features/region/RegionProvider'

type Props = ReviewItem & {
  saveFailed: boolean
  /** Nulo tira a resposta. */
  onAnswer: (answer: Answer | null) => void
}

export function SupportCard({ support, answer, saveFailed, onAnswer }: Props) {
  const { weeklyReview: texts } = useTexts()

  // Sem resposta, um arquivado sairia da semana na hora, sem volta pela tela. Ele só pode ser corrigido.
  const status = support.archived ? texts.archived : answer === null ? texts.unanswered : null

  return (
    <Card>
      <OptionList
        label={support.text}
        options={ANSWERS.map((value) => ({ value, label: texts.answers[value] }))}
        selected={answer}
        onSelect={onAnswer}
      />
      {saveFailed && <ErrorMessage text={texts.saveFailed} />}
      {/* A linha tem a altura do botão: responder não empurra o próximo apoio sob o dedo. */}
      <View style={styles.footer}>
        {status === null ? (
          <Button
            variant="text"
            label={texts.clearAnswer}
            a11yLabel={texts.clearAnswerA11yLabel(support.text)}
            onPress={() => onAnswer(null)}
          />
        ) : (
          <AppText variant="label" color="textSecondary" style={styles.status}>
            {status}
          </AppText>
        )}
      </View>
    </Card>
  )
}

const styles = StyleSheet.create({
  footer: { minHeight: MIN_TOUCH_SIZE, flexDirection: 'row', alignItems: 'center' },
  status: { flexShrink: 1, paddingVertical: SPACE.m, paddingHorizontal: SPACE.l },
})
