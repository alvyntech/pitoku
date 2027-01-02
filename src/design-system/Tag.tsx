import type { LucideIcon } from 'lucide-react-native'
import { StyleSheet, View } from 'react-native'

import { Icon } from './Icon'
import { AppText } from './AppText'
import { SPACE, RADIUS, type Color } from './tokens'
import { useColors } from './useColors'

const TONES = {
  neutral: { background: 'accentSubtle', text: 'accent' },
  positive: { background: 'positiveSubtle', text: 'positive' },
  waiting: { background: 'waitingSubtle', text: 'waiting' },
} satisfies Record<string, { background: Color; text: Color }>

type Props = {
  /** Diz a situação por escrito: a cor nunca é o único sinal. */
  text: string
  tone?: keyof typeof TONES
  icon?: LucideIcon
}

export function Tag({ text, tone = 'neutral', icon }: Props) {
  const colors = useColors()
  const { background, text: color } = TONES[tone]

  return (
    <View style={[styles.tag, { backgroundColor: colors[background] }]}>
      {icon && <Icon glyph={icon} color={color} size={14} />}
      <AppText variant="tag" color={color} style={styles.text}>
        {text}
      </AppText>
    </View>
  )
}

const styles = StyleSheet.create({
  tag: {
    alignSelf: 'flex-start',
    maxWidth: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.xs,
    paddingVertical: SPACE.xs,
    paddingHorizontal: SPACE.m,
    borderRadius: RADIUS.tag,
  },
  text: { flexShrink: 1 },
})
