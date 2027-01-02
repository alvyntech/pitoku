import { StyleSheet, View } from 'react-native'

import { AppText } from '@/design-system/AppText'
import { SPACE } from '@/design-system/tokens'
import type { IsoDate } from '@/domain/date'
import { formatHours } from '@/domain/draft'
import type { EntryData } from '@/domain/entry'
import { useTexts } from '@/features/region/RegionProvider'

type Props = { data: EntryData; support: string | null; today: IsoDate }

/** O que foi informado em um registro, ou em uma versão anterior dele. */
export function EntryFacts({ data, support, today }: Props) {
  const { diary, entry: texts, dates } = useTexts()
  const { type, date, note, role, channel, hoursOut, repliedOn } = data
  const long = (day: IsoDate) => diary.day(dates.long(day, today))

  const facts: [label: string, value: string | null][] = [
    [diary.entry.date, long(date)],
    [texts.hoursOut, hoursOut === null ? null : formatHours(hoursOut)],
    [texts.channel, channel && texts.channels[channel]],
    [texts.support, support],
    [type === 'stay_home' ? texts.whoAsked : texts.whoTookPart, role && texts.roles[role]],
    [texts.questions[type], note],
    [diary.entry.repliedOn, repliedOn && long(repliedOn)],
  ]

  return facts.map(
    ([label, value]) =>
      value !== null && (
        <View key={label} accessible style={styles.fact}>
          <AppText variant="caption" color="textSecondary">
            {label}
          </AppText>
          <AppText>{value}</AppText>
        </View>
      ),
  )
}

const styles = StyleSheet.create({ fact: { gap: SPACE.xs } })
