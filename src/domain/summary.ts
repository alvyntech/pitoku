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

// The summary is built once, in `buildSummary`. The full text comes from it through `summaryText`. The
// preview and the PDF come from the same page, through `paginateSummary`. The code here only organizes and
// counts what the family wrote, without comparing, classifying or concluding (ADR 0003).

/** The order of the document. “O que funcionou” always comes first and cannot be turned off. */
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
  /** Both days are part of the period. */
  start: IsoDate
  end: IsoDate
  /** Those the family left on, in any order. Without the list, all are included. */
  sections?: readonly OptionalSection[]
}

export type SummaryData = {
  nickname: string
  /** The name of the grade in the region, such as “8º ano”. */
  grade: string
  entries: readonly Entry[]
  /** Includes the archived ones: a support that left the plan still gives its name to an entry. */
  supports: readonly Support[]
  goals: readonly Goal[]
  reviews: readonly WeeklyReview[]
}

export type SummaryItem = {
  /** The id of the entry, the support or the goal. The line with the counts uses `count`. */
  id: string
  text: string
  /**
   * What the line says, regardless of how the period shows the dates. A total of the period carries the dates
   * of the period: the same count in another period is another fact. If this changes, an earlier edit is about
   * other facts (see `summary-adjustments.ts`).
   */
  facts: string
  /** The question of an open goal. It has its own line and is never cut. */
  question: string | null
  /** Goes on the page before the others when not everything fits. */
  priority: boolean
}

export type SummarySection = {
  id: SummarySectionId
  title: string
  items: SummaryItem[]
  /** What the section shows when it has no items. */
  empty: string
}

export type Summary = {
  title: string
  subtitle: string
  sections: SummarySection[]
  signature: string
}

/** What the summary uses from the interface texts. `useTexts()` already has this shape. */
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

/** A line that adds up the whole period, such as the count of days and the answers about a support. */
const total = (
  id: string,
  text: string,
  { start, end }: Pick<SummaryOptions, 'start' | 'end'>,
  others: Partial<SummaryItem> = {},
) => item(id, text, { facts: toSingleLine(join([start, end, text])), ...others })

const compare = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0)
/** From most recent to oldest, with a tiebreaker that does not depend on the order of arrival. */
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
        // A full day is already in the count. It is listed only when the family wrote something in it.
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
    // The reply may come after the period and fall in another year.
    const replyWithYear = withYear || repliedOn?.slice(0, 4) !== date.slice(0, 4)
    const details = join([
      channel && texts.channels[channel],
      role && texts.roles[role],
      !!hoursOut && summary.hoursOut(hoursOut),
      supportId !== null && supportName.get(supportId),
      note,
    ])
    return join([
      // Comes before the text of the family, to stay on the page when that text is cut.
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

/** A type without entries is not shown as zero: it may just not have been noted down. */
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

/** The active supports, and the archived ones with an answer in any week that touches the period. */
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

/** Today's active goals, with the open ones first. They do not depend on the period. */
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

/** Only the date: whoever receives the file sees its name, which cannot carry the nickname. */
export const pdfFileName = (now: Date): string => `resumo-da-reuniao-${dateOf(now)}.pdf`

/** The full text, with everything the page may have left out. */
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
