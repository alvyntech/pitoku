import { startOfWeek, addDays, type IsoDate } from './date'
import { supportsToReview, type Support, type Answer, type WeeklyReview } from './plan'

/** Um apoio em uma semana. A resposta é nula enquanto a família não responde. */
export type ReviewItem = { support: Support; answer: Answer | null }

export type HistoryWeek = {
  /** A segunda-feira da semana. */
  week: IsoDate
  /** Só os apoios com resposta. Vazio quando a semana inteira ficou sem nenhuma. */
  items: { support: Support; answer: Answer }[]
}

/** O domingo que fecha a semana deste dia. */
export const endOfWeek = (day: IsoDate): IsoDate => addDays(startOfWeek(day), 6)

/** O que a revisão da semana de um dia mostra, na ordem dos apoios no plano. */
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
 * As semanas antes da atual, da mais recente até a primeira com resposta. As que ficaram sem resposta
 * no meio também entram. Um apoio sem resposta não aparece na semana: ele pode ter sido criado depois
 * dela. Só organiza o que a família marcou: não soma nem compara (ADR 0003).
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

/** As revisões depois de uma resposta. Nula, tira a que havia. */
export function withAnswer(
  reviews: readonly WeeklyReview[],
  supportId: string,
  week: IsoDate,
  answer: Answer | null,
): WeeklyReview[] {
  const others = reviews.filter((r) => r.supportId !== supportId || r.week !== week)
  return answer === null ? others : [...others, { supportId, week, answer }]
}
