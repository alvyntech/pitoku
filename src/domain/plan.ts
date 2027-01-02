import { startOfWeek, type IsoDate } from './date'
import { requiredText, textOrNull } from './text'

export type GoalData = {
  text: string
  /** Como perceber que a meta foi alcançada. Nulo deixa a meta em aberto. */
  criterion: string | null
}

export type Goal = GoalData & { id: string; profileId: string; archived: boolean }

export type SupportData = { text: string }

export type Support = SupportData & { id: string; profileId: string; archived: boolean }

export const ANSWERS = ['yes', 'partly', 'no', 'not_sure'] as const
export type Answer = (typeof ANSWERS)[number]

/** A resposta sobre um apoio em uma semana. Semana sem resposta não tem revisão. */
export type WeeklyReview = {
  supportId: string
  /** A segunda-feira da semana. */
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
 * Os apoios que a revisão da semana de um dia mostra: os ativos e os arquivados que já têm resposta nela.
 * Por isso um apoio arquivado sai das próximas revisões e continua nas que a família respondeu.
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
 * A pergunta que a família leva à escola sobre uma meta em aberto, ou nulo. O texto vem pronto e é o
 * mesmo para toda meta: o app não avalia o que está escrito nela (ADR 0003).
 */
export function goalQuestion(
  goal: Pick<Goal, 'criterion' | 'archived'>,
  question: string,
): string | null {
  return !goal.archived && isOpenGoal(goal) ? question : null
}
