import { startOfWeek, type IsoDate } from './date'
import { requiredText, textOrNull } from './text'

export type GoalData = {
  text: string
  /** How to tell that the goal was reached. Null leaves the goal open. */
  criterion: string | null
}

export type Goal = GoalData & { id: string; profileId: string; archived: boolean }

export type SupportData = { text: string }

export type Support = SupportData & { id: string; profileId: string; archived: boolean }

export const ANSWERS = ['yes', 'partly', 'no', 'not_sure'] as const
export type Answer = (typeof ANSWERS)[number]

/** The answer about a support in one week. A week without an answer has no review. */
export type WeeklyReview = {
  supportId: string
  /** The Monday of the week. */
  week: IsoDate
  answer: Answer
}

export function prepareGoal({
  text,
  criterion,
}: Pick<GoalData, 'text'> & Partial<GoalData>): GoalData {
  return { text: requiredText(text, 'text'), criterion: textOrNull(criterion) }
}

export function prepareSupport({ text }: SupportData): SupportData {
  return { text: requiredText(text, 'text') }
}

/**
 * The supports that the weekly review of a day shows: the active ones, and the archived ones already answered
 * in that week. So an archived support leaves the next reviews and stays in those the family answered.
 */
export function supportsToReview(
  supports: readonly Support[],
  reviews: readonly WeeklyReview[],
  day: IsoDate,
): Support[] {
  const week = startOfWeek(day)
  const answered = new Set(
    reviews.filter((review) => review.week === week).map(({ supportId }) => supportId),
  )
  return supports.filter(({ id, archived }) => !archived || answered.has(id))
}

export function isOpenGoal({ criterion }: Pick<Goal, 'criterion'>): boolean {
  return criterion === null
}

/**
 * The question the family takes to the school about an open goal, or null. The text is ready-made and the
 * same for every goal: the app does not judge what is written in it (ADR 0003).
 */
export function goalQuestion(
  goal: Pick<Goal, 'criterion' | 'archived'>,
  question: string,
): string | null {
  return !goal.archived && isOpenGoal(goal) ? question : null
}
