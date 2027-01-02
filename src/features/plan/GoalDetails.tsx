import MessageCircleMore from 'lucide-react-native/icons/message-circle-more'
import { StyleSheet, View } from 'react-native'

import { Tag } from '@/design-system/Tag'
import { AppText } from '@/design-system/AppText'
import { SPACE } from '@/design-system/tokens'
import { goalQuestion, type Goal } from '@/domain/plan'
import { useTexts } from '@/features/region/RegionProvider'

/** O critério da meta, ou a pergunta de quando ele falta. */
export function GoalDetails({ goal }: { goal: Goal }) {
  const texts = useTexts().plan.goals
  const question = goalQuestion(goal, texts.question)

  return (
    <>
      {goal.criterion !== null && (
        <View style={styles.group}>
          <AppText variant="caption" color="textSecondary">
            {texts.howToFollow}
          </AppText>
          <AppText>{goal.criterion}</AppText>
        </View>
      )}
      {question !== null && (
        <View style={styles.group}>
          <Tag text={texts.open} tone="waiting" icon={MessageCircleMore} />
          <AppText>{question}</AppText>
        </View>
      )}
    </>
  )
}

const styles = StyleSheet.create({
  group: { gap: SPACE.xs },
})
