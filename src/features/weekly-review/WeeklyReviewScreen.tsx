import { useState } from 'react'

import { Button } from '@/design-system/Button'
import { Card } from '@/design-system/Card'
import { ErrorMessage } from '@/design-system/ErrorMessage'
import { AppText } from '@/design-system/AppText'
import { useIosAnnouncement } from '@/design-system/useIosAnnouncement'
import type { IsoDate } from '@/domain/date'
import { useTexts } from '@/features/region/RegionProvider'
import { StackScreen } from '@/features/navigation/StackScreen'
import { SupportCard } from './SupportCard'
import { WeekHistory } from './WeekHistory'
import { WeekSwitcher } from './WeekSwitcher'
import { useWeeklyReview } from './useWeeklyReview'

/** One press per support, saved at once. There is no sum, score or reminder (ADR 0003). */
export function WeeklyReviewScreen() {
  const { weeklyReview: texts, dates } = useTexts()
  const { today, week, items, history, ...review } = useWeeklyReview()
  const [historyVisits, setHistoryVisits] = useState(0)

  const period = dates.week(week, today)
  // On opening, the screen reader already reads the title. The announcement is only for when the
  // week changes. It lives here, not in `WeekSwitcher`, because the `key` below recreates that one
  // and it would not know that the week changed.
  const [onOpen] = useState(period)
  const [changed, setChanged] = useState(false)
  if (!changed && period !== onOpen) setChanged(true)
  useIosAnnouncement(changed ? period : undefined)

  const openFromHistory = (other: IsoDate) => {
    review.goTo(other)
    setHistoryVisits((times) => times + 1)
  }

  return (
    // The `key` recreates the screen at the top: the history is at the bottom, far from the answers
    // of the open week.
    <StackScreen key={historyVisits} title={texts.title}>
      <WeekSwitcher
        period={period}
        isCurrent={review.isCurrent}
        onBack={review.goToPrevious}
        onNext={review.goToNext}
        onBackToThisWeek={review.backToThisWeek}
      />

      {review.loadFailed && (
        <Card>
          <ErrorMessage text={texts.loadFailed} />
          <Button variant="secondary" label={texts.retry} onPress={() => void review.load()} />
        </Card>
      )}

      {items && items.length > 0 && (
        <>
          <AppText variant="section" header>
            {texts.question}
          </AppText>
          <AppText color="textSecondary">{texts.help}</AppText>
          {items.map((item) => (
            <SupportCard
              key={item.support.id}
              {...item}
              saveFailed={review.saveFailed(item.support.id)}
              onAnswer={(answer) => void review.saveAnswer(item.support.id, answer)}
            />
          ))}
        </>
      )}
      {items?.length === 0 && <AppText>{texts.noSupports}</AppText>}

      {history && history.length > 0 && (
        <WeekHistory weeks={history} today={today} onReview={openFromHistory} />
      )}
    </StackScreen>
  )
}
