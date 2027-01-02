import { checkDate, dateOf, type IsoDate } from './date'
import { InvalidDataError } from './invalid-data'
import { toSingleLine } from './lines'
import {
  isOpenGoal,
  goalQuestion,
  ANSWERS,
  type Support,
  type Goal,
  type Answer,
  type WeeklyReview,
} from './plan'
import type { Channel, Role, Entry, EntryType } from './entry'
import { endOfWeek } from './review'

// O resumo é montado uma vez, em `buildSummary`. O texto completo sai dele por `summaryText`. A
// prévia e o PDF saem da mesma página, por `paginateSummary`. Aqui só se organiza e se conta o que a
// família escreveu, sem comparar, classificar nem concluir (ADR 0003).

/** A ordem do documento. “O que funcionou” abre sempre e não pode ser desligada. */
export const SUMMARY_SECTIONS = [
  'worked',
  'days',
  'incidents',
  'chats',
  'supports',
  'goals',
] as const
export type SummarySectionId = (typeof SUMMARY_SECTIONS)[number]
export type OptionalSection = Exclude<SummarySectionId, 'worked'>

export type SummaryOptions = {
  /** Os dois dias entram no período. */
  start: IsoDate
  end: IsoDate
  /** As que a família deixou ligadas, em qualquer ordem. Sem a lista, entram todas. */
  sections?: readonly OptionalSection[]
}

export type SummaryData = {
  nickname: string
  /** O nome do ano na localidade, como “8º ano”. */
  grade: string
  entries: readonly Entry[]
  /** Com os arquivados: um apoio que saiu do plano ainda dá nome a um registro. */
  supports: readonly Support[]
  goals: readonly Goal[]
  reviews: readonly WeeklyReview[]
}

export type SummaryItem = {
  /** O id do registro, do apoio ou da meta. A linha das contagens usa `count`. */
  id: string
  text: string
  /**
   * O que a linha diz, sem depender de como o período mostra as datas. Um total do período leva junto as
   * datas dele: a mesma contagem em outro período é outro fato. Se mudar, uma edição feita antes fala de
   * outros fatos (veja `summary-adjustments.ts`).
   */
  facts: string
  /** A pergunta de uma meta em aberto. Fica em linha própria e nunca é cortada. */
  question: string | null
  /** Entra na página antes dos outros quando não cabe tudo. */
  priority: boolean
}

export type SummarySection = {
  id: SummarySectionId
  title: string
  items: SummaryItem[]
  /** O que a seção mostra quando não tem itens. */
  empty: string
}

export type Summary = {
  title: string
  subtitle: string
  sections: SummarySection[]
  signature: string
}

/** O que o resumo usa dos textos da interface. `useTextos()` já tem este formato. */
export type SummaryTexts = {
  summary: {
    title: string
    period: (start: IsoDate, end: IsoDate) => string
    day: (date: IsoDate, withYear: boolean) => string
    sections: Record<SummarySectionId, { title: string; empty: string }>
    fullDays: (n: number) => string
    shortDays: (n: number) => string
    stayHomeRequests: (n: number) => string
    reportedHours: (hours: number) => string
    hoursOut: (hours: number) => string
    repliedOn: (day: string) => string
    supportAnswer: (answer: string, weeks: number) => string
    unansweredSupport: string
    signature: string
  }
  entry: {
    waiting: string
    types: Record<EntryType, { title: string }>
    roles: Record<Role, string>
    channels: Record<Channel, string>
  }
  weeklyReview: { answers: Record<Answer, string> }
  plan: { goals: { question: string } }
}

const join = (parts: readonly (string | null | undefined | false)[]) =>
  parts.filter(Boolean).join(' · ')

const item = (id: string, text: string, others: Partial<SummaryItem> = {}): SummaryItem => ({
  id,
  text: toSingleLine(text),
  facts: toSingleLine(text),
  question: null,
  priority: false,
  ...others,
})

/** Uma linha que soma o período inteiro, como a contagem dos dias e as respostas de um apoio. */
const total = (
  id: string,
  text: string,
  { start, end }: Pick<SummaryOptions, 'start' | 'end'>,
  others: Partial<SummaryItem> = {},
) => item(id, text, { facts: toSingleLine(join([start, end, text])), ...others })

const compare = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0)
/** Do mais recente ao mais antigo, com um desempate que não depende da ordem de chegada. */
const latest = (a: Entry, b: Entry) =>
  compare(b.date, a.date) || compare(b.createdAt, a.createdAt) || compare(a.id, b.id)

export function buildSummary(
  data: SummaryData,
  { start, end, sections }: SummaryOptions,
  texts: SummaryTexts,
): Summary {
  if (checkDate(start, 'start') > checkDate(end, 'end')) throw new InvalidDataError('period')

  const { summary } = texts
  const inPeriod = data.entries.filter(({ date }) => date >= start && date <= end).sort(latest)
  const ofType = (...types: EntryType[]) => inPeriod.filter(({ type }) => types.includes(type))
  const line = entryLine(data.supports, start.slice(0, 4) !== end.slice(0, 4), texts)

  const build: Record<SummarySectionId, () => SummaryItem[]> = {
    worked: () => ofType('worked').map((entry) => line(entry)),
    days: () => {
      const count = countDays(inPeriod, summary)
      return [
        ...(count ? [total('count', count, { start, end }, { priority: true })] : []),
        // Um dia completo já está na contagem. Só entra na lista quando a família escreveu algo nele.
        ...ofType('full_day', 'short_day', 'stay_home')
          .filter(({ type, note }) => type !== 'full_day' || note)
          .map((entry) => line(entry, true)),
      ]
    },
    incidents: () => ofType('incident').map((entry) => line(entry)),
    chats: () => {
      const chats = ofType('chat')
      return [
        ...chats.filter(({ waiting }) => waiting),
        ...chats.filter(({ waiting }) => !waiting),
      ].map((entry) => line(entry))
    },
    supports: () => supportItems(data, start, end, texts),
    goals: () => goalItems(data.goals, texts.plan.goals.question),
  }

  return {
    title: summary.title,
    subtitle: toSingleLine(join([data.nickname, data.grade, summary.period(start, end)])),
    sections: SUMMARY_SECTIONS.filter(
      (id) => id === 'worked' || !sections || sections.includes(id),
    ).map((id) => ({ id, ...summary.sections[id], items: build[id]() })),
    signature: summary.signature,
  }
}

function entryLine(
  supports: readonly Support[],
  withYear: boolean,
  { summary, entry: texts }: SummaryTexts,
) {
  const supportName = new Map(supports.map(({ id, text }) => [id, text]))

  const write = (entry: Entry, withType: boolean, withYear: boolean): string => {
    const { date, type, role, channel, hoursOut, repliedOn, supportId, note } = entry
    // A resposta pode ser posterior ao período e cair em outro ano.
    const replyWithYear = withYear || repliedOn?.slice(0, 4) !== date.slice(0, 4)
    const details = join([
      channel && texts.channels[channel],
      role && texts.roles[role],
      !!hoursOut && summary.hoursOut(hoursOut),
      supportId !== null && supportName.get(supportId),
      note,
    ])
    return join([
      // Vem antes do texto da família, para continuar na página quando ele é cortado.
      entry.waiting && texts.waiting,
      summary.day(date, withYear),
      (withType || !details) && texts.types[type].title,
      repliedOn && summary.repliedOn(summary.day(repliedOn, replyWithYear)),
      details,
    ])
  }

  return (entry: Entry, withType = false): SummaryItem =>
    item(entry.id, write(entry, withType, withYear), {
      facts: toSingleLine(write(entry, withType, true)),
    })
}

/** Um tipo sem registro não aparece como zero: pode só não ter sido anotado. */
function countDays(entries: readonly Entry[], texts: SummaryTexts['summary']): string {
  const dates = (type: EntryType) =>
    new Set(entries.filter((entry) => entry.type === type).map(({ date }) => date)).size
  const full = dates('full_day')
  const short = dates('short_day')
  const requests = entries.filter(({ type }) => type === 'stay_home').length
  const hours = entries.reduce((total, { hoursOut }) => total + (hoursOut ?? 0), 0)
  return join([
    full > 0 && texts.fullDays(full),
    short > 0 && texts.shortDays(short),
    hours > 0 && texts.reportedHours(Math.round(hours * 100) / 100),
    requests > 0 && texts.stayHomeRequests(requests),
  ])
}

/** Os apoios ativos e os arquivados que têm resposta em alguma semana que toca o período. */
function supportItems(
  { supports, reviews }: SummaryData,
  start: IsoDate,
  end: IsoDate,
  { summary, weeklyReview }: SummaryTexts,
): SummaryItem[] {
  const inPeriod = reviews.filter((review) => review.week <= end && endOfWeek(review.week) >= start)
  return supports.flatMap(({ id, text, archived }) => {
    const answers = inPeriod.filter(({ supportId }) => supportId === id)
    if (archived && answers.length === 0) return []
    const count = ANSWERS.flatMap((answer) => {
      const weeks = answers.filter((review) => review.answer === answer).length
      return weeks > 0 ? [summary.supportAnswer(weeklyReview.answers[answer], weeks)] : []
    })
    const line = join([text, count.join(', ') || summary.unansweredSupport])
    return [total(id, line, { start, end })]
  })
}

/** As metas ativas de hoje, com as em aberto primeiro. Não dependem do período. */
function goalItems(goals: readonly Goal[], question: string): SummaryItem[] {
  const active = goals.filter(({ archived }) => !archived)
  return [
    ...active
      .filter(isOpenGoal)
      .map((goal) =>
        item(goal.id, goal.text, { question: goalQuestion(goal, question), priority: true }),
      ),
    ...active
      .filter((goal) => !isOpenGoal(goal))
      .map((goal) => item(goal.id, join([goal.text, goal.criterion]))),
  ]
}

/** Só a data: o nome do arquivo fica à vista de quem recebe e não pode trazer o apelido. */
export const pdfFileName = (now: Date): string => `resumo-da-reuniao-${dateOf(now)}.pdf`

/** O texto completo, com tudo o que a página possa ter deixado de fora. */
export function summaryText({ title, subtitle, sections, signature }: Summary): string {
  return [
    title,
    subtitle,
    '',
    ...sections.flatMap((section) => [
      section.title,
      ...(section.items.length > 0
        ? section.items.flatMap(({ text, question }) => [
            `• ${text}`,
            ...(question === null ? [] : [`  ${question}`]),
          ])
        : [section.empty]),
      '',
    ]),
    signature,
  ].join('\n')
}
