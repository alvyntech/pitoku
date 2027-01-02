import { useState } from 'react'
import { StyleSheet, View } from 'react-native'

import { Button } from '@/design-system/Button'
import { Card } from '@/design-system/Card'
import { AppText } from '@/design-system/AppText'
import { SPACE } from '@/design-system/tokens'
import type { IsoDate } from '@/domain/date'
import type { HistoryWeek } from '@/domain/review'
import { useTexts } from '@/features/region/RegionProvider'

/** About two months at a time. */
const WEEKS_PER_PAGE = 8

type Props = {
  weeks: HistoryWeek[]
  today: IsoDate
  onReview: (week: IsoDate) => void
}

/** Only the words that the family marked, week by week. */
export function WeekHistory({ weeks, today, onReview }: Props) {
  const { weeklyReview: texts, dates } = useTexts()
  const [count, setCount] = useState(WEEKS_PER_PAGE)

  return (
    <View style={styles.section}>
      <AppText variant="section" header>
        {texts.history.title}
      </AppText>
      {weeks.slice(0, count).map(({ week, items }) => {
        const period = dates.week(week, today)
        return (
          <Card key={week}>
            <AppText variant="label" header>
              {period}
            </AppText>
            {items.length === 0 && <AppText>{texts.unansweredWeek}</AppText>}
            {items.map(({ support, answer }) => (
              <AppText key={support.id}>
                {texts.history.item(support.text, texts.answers[answer])}
              </AppText>
            ))}
            <Button
              variant="text"
              label={texts.history.review}
              a11yLabel={texts.history.reviewA11yLabel(period)}
              onPress={() => onReview(week)}
            />
          </Card>
        )
      })}
      {weeks.length > count && (
        <Button
          variant="secondary"
          label={texts.history.showMore}
          onPress={() => setCount(count + WEEKS_PER_PAGE)}
        />
      )}
    </View>
  )
}

const styles = StyleSheet.create({ section: { gap: SPACE.l } })
