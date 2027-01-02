import { startOfWeek, addDays, type IsoDate } from './date'
import { supportsToReview, type Support, type Answer, type WeeklyReview } from './plan'

/** A support in one week. The answer is null until the family answers. */
export type ReviewItem = { support: Support; answer: Answer | null }

export type HistoryWeek = {
  /** The Monday of the week. */
  week: IsoDate
  /** Only the supports with an answer. Empty when the whole week had none. */
  items: { support: Support; answer: Answer }[]
}

/** The Sunday that closes the week of this day. */
export const endOfWeek = (day: IsoDate): IsoDate => addDays(startOfWeek(day), 6)

/** What the weekly review of a day shows, in the order of the supports in the plan. */
export function weekReview(
  supports: readonly Support[],
  reviews: readonly WeeklyReview[],
  day: IsoDate,
): ReviewItem[] {
  const week = startOfWeek(day)
  const answers = new Map(
    reviews
      .filter((review) => review.week === week)
      .map(({ supportId, answer }) => [supportId, answer]),
  )
  return supportsToReview(supports, reviews, day).map((support) => ({
    support,
    answer: answers.get(support.id) ?? null,
  }))
}

/**
 * The weeks before the current one, from the most recent back to the first with an answer. Weeks without
 * answers in between are included too. A support without an answer is not shown in the week: it may have
 * been created later. It only organizes what the family marked: no totals, no comparisons (ADR 0003).
 */
export function weekHistory(
  supports: readonly Support[],
  reviews: readonly WeeklyReview[],
  today: IsoDate,
): HistoryWeek[] {
  const first = reviews.map(({ week }) => week).sort()[0]
  if (!first) return []

  const history: HistoryWeek[] = []
  for (let week = addDays(startOfWeek(today), -7); week >= first; week = addDays(week, -7)) {
    const items = weekReview(supports, reviews, week).flatMap(({ support, answer }) =>
      answer === null ? [] : [{ support, answer }],
    )
    history.push({ week, items })
  }
  return history
}

/** The reviews after an answer. Null removes the existing one. */
export function withAnswer(
  reviews: readonly WeeklyReview[],
  supportId: string,
  week: IsoDate,
  answer: Answer | null,
): WeeklyReview[] {
  const others = reviews.filter((r) => r.supportId !== supportId || r.week !== week)
  return answer === null ? others : [...others, { supportId, week, answer }]
}
