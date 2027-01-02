import MessageCircleMore from 'lucide-react-native/icons/message-circle-more'
import { StyleSheet, View } from 'react-native'

import { Tag } from '@/design-system/Tag'
import { AppText } from '@/design-system/AppText'
import { SPACE } from '@/design-system/tokens'
import { goalQuestion, type Goal } from '@/domain/plan'
import { useTextos } from '@/features/localidade/LocalidadeProvider'

/** O critério da meta, ou a pergunta de quando ele falta. */
export function DetalheDaMeta({ meta }: { meta: Goal }) {
  const textos = useTextos().plan.goals
  const pergunta = goalQuestion(meta, textos.question)

  return (
    <>
      {meta.criterion !== null && (
        <View style={estilos.grupo}>
          <AppText variant="caption" color="textSecondary">
            {textos.comoAcompanhar}
          </AppText>
          <AppText>{meta.criterion}</AppText>
        </View>
      )}
      {pergunta !== null && (
        <View style={estilos.grupo}>
          <Tag text={textos.emAberto} tone="waiting" icon={MessageCircleMore} />
          <AppText>{pergunta}</AppText>
        </View>
      )}
    </>
  )
}

const estilos = StyleSheet.create({
  grupo: { gap: SPACE.xs },
})
