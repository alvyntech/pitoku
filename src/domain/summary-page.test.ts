import { describe, expect, it } from 'vitest'
import { pageHeight, PAGE, paginateSummary } from './summary-page'
import { SUMMARY_SECTIONS, type SummaryItem, type Summary, type SummarySectionId } from './summary'

const texts = {
  more: (n: number) => `mais ${n}`,
  notice: (omitted: number, truncated: number) => `${omitted} fora, ${truncated} em parte`,
}
const LONG = 'Texto de exemplo com muitas palavras. '.repeat(60)
const QUESTION = 'Como vamos saber?'

const list = (
  prefix: string,
  n: number,
  text = 'Um fato.',
  others: Partial<SummaryItem> = {},
): SummaryItem[] =>
  Array.from({ length: n }, (_, i) => ({
    id: `${prefix}${i}`,
    text,
    facts: text,
    question: null,
    priority: false,
    ...others,
  }))
const openGoal = (n: number, text: string) =>
  list('m', n, text, { question: QUESTION, priority: true })

const summaryWith = (items: Partial<Record<SummarySectionId, SummaryItem[]>>): Summary => ({
  title: 'Reunião',
  subtitle: 'Léo',
  sections: SUMMARY_SECTIONS.map((id) => ({
    id,
    title: id,
    empty: 'Nada.',
    items: items[id] ?? [],
  })),
  signature: 'Família',
})
const paginate = (items: Parameters<typeof summaryWith>[0]) =>
  paginateSummary(summaryWith(items), texts)
const section = (page: ReturnType<typeof paginate>, id: SummarySectionId) =>
  page.sections.find((found) => found.id === id)!

const full = (text: string) => ({
  worked: list('f', 60, text),
  days: [...list('count', 1, '9 dias', { priority: true }), ...list('d', 120, text)],
  incidents: list('i', 60, text),
  chats: list('c', 60, text),
  supports: list('a', 30, text),
  goals: [...openGoal(3, text), ...list('n', 30, text)],
})

describe('when everything fits', () => {
  it('includes everything, without a notice', () => {
    const page = paginate({ worked: list('f', 3), goals: openGoal(1, 'Meta') })
    expect(page).toMatchObject({ omitted: 0, truncated: 0, notice: null })
    expect(section(page, 'worked').items.map(({ id }) => id)).toEqual(['f0', 'f1', 'f2'])
    expect(section(page, 'goals').items[0]).toMatchObject({
      lines: ['Meta'],
      question: [QUESTION],
    })
    expect(section(page, 'incidents')).toMatchObject({ items: [], empty: ['Nada.'], more: null })
  })

  it('does not cut a long text if there is space for it', () => {
    const text = 'Texto de exemplo com muitas palavras. '.repeat(12).trim()
    const [item] = section(paginate({ incidents: list('i', 1, text) }), 'incidents').items
    expect(item!.lines.length).toBeGreaterThan(3)
    expect(item!.lines.join(' ')).toBe(text)
  })

  it('with nothing in the period, it fits and still has all the sections', () => {
    const page = paginate({})
    expect(page.sections.map(({ id }) => id)).toEqual([...SUMMARY_SECTIONS])
    expect(page.notice).toBeNull()
    expect(pageHeight(page)).toBeLessThanOrEqual(PAGE.height)
  })
})

describe('when not everything fits', () => {
  it.each([
    ['short', 'Um fato.'],
    ['long', LONG],
    ['unspaced', 'a'.repeat(3000)],
    ['non-Latin', 'ユ'.repeat(800)],
  ])('with %s texts, uses an almost full page', (_testCase, text) => {
    const height = pageHeight(paginate(full(text)))
    expect(height).toBeLessThanOrEqual(PAGE.height)
    expect(height).toBeGreaterThan(PAGE.height - 5 * PAGE.line)
  })

  it('counts what was omitted, in the section and on the page', () => {
    const items = full(LONG)
    const page = paginate(items)
    for (const { id, items: inside, omitted, more } of page.sections) {
      expect(inside.length + omitted).toBe(items[id].length)
      expect(more).toBe(omitted > 0 ? `mais ${omitted}` : null)
    }
    const inside = page.sections.flatMap((s) => s.items)
    const total = Object.values(items).flat().length
    expect(page.omitted).toBe(total - inside.length)
    expect(page.truncated).toBe(inside.filter(({ lines }) => lines.at(-1)!.endsWith('…')).length)
    expect(page.truncated).toBeGreaterThan(0)
    expect(page.notice).toBe(`${page.omitted} fora, ${page.truncated} em parte`)
  })

  it('also gives the notice when only one text was cut', () => {
    expect(paginate({ incidents: list('i', 1, LONG.repeat(3)) })).toMatchObject({
      omitted: 0,
      truncated: 1,
      notice: '0 fora, 1 em parte',
    })
  })

  it('uses the spare lines to show more of the truncated texts', () => {
    const fullHeight = PAGE.height - PAGE.line
    const one = paginate({ incidents: list('i', 1, LONG.repeat(3)) })
    expect(pageHeight(one)).toBeGreaterThan(fullHeight)
    expect(pageHeight(one)).toBeLessThanOrEqual(PAGE.height)

    const many = paginate({
      incidents: list('i', 2, LONG.repeat(3)),
      chats: [...list('c', 1), ...list('d', 1, LONG.repeat(3))],
    })
    expect(pageHeight(many)).toBeGreaterThan(fullHeight)
    expect(pageHeight(many)).toBeLessThanOrEqual(PAGE.height)
    const truncatedItems = many.sections
      .flatMap(({ items }) => items)
      .filter(({ truncated }) => truncated)
    const lines = truncatedItems.map((item) => item.lines.length)
    expect(lines).toHaveLength(3)
    expect(Math.max(...lines) - Math.min(...lines)).toBeLessThanOrEqual(1)
  })

  it('does not skip items in the middle of the section', () => {
    for (const { id, items } of paginate(full('Um fato.')).sections)
      expect(items.map((item) => item.id)).toEqual(
        full('')
          [id].slice(0, items.length)
          .map((item) => item.id),
      )
  })

  it('keeps an example of what worked, the count and all the questions', () => {
    const page = paginate(full(LONG))
    expect(page.sections[0]!.items[0]!.id).toBe('f0')
    expect(section(page, 'days').items[0]!.id).toBe('count0')
    const questions = section(page, 'goals').items.filter(({ question }) => question.length > 0)
    expect(questions.map(({ id }) => id)).toEqual(['m0', 'm1', 'm2'])
  })

  it('shortens the texts before omitting an open goal', () => {
    const page = paginate({ ...full(LONG), goals: openGoal(9, LONG) })
    expect(section(page, 'goals')).toMatchObject({ omitted: 0 })
    expect(pageHeight(page)).toBeLessThanOrEqual(PAGE.height)
  })

  it('with too many goals for one page, counts the omitted ones', () => {
    const page = paginate({ ...full(LONG), goals: openGoal(80, LONG) })
    const { items, omitted } = section(page, 'goals')
    expect(omitted).toBe(80 - items.length)
    expect(items.every(({ question }) => question[0] === QUESTION)).toBe(true)
    expect(page.sections[0]!.items).toHaveLength(1)
    expect(pageHeight(page)).toBeLessThanOrEqual(PAGE.height)
  })

  it('always gives the same result, without changing the summary', () => {
    const summary = summaryWith(full(LONG))
    const before = JSON.stringify(summary)
    expect(paginateSummary(summary, texts)).toEqual(paginateSummary(summary, texts))
    expect(JSON.stringify(summary)).toBe(before)
  })
})
