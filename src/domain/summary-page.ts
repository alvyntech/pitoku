import { wrapLines } from './lines'
import type { SummaryItem, Summary, SummarySection, SummarySectionId } from './summary'

/**
 * The measures of the A4 sheet, in points. The preview and the PDF use these values and do not break the
 * lines again: this is what guarantees a single page, with the same content in both.
 */
export const PAGE = {
  width: 595,
  height: 842,
  margin: 40,
  /** The title, up to two lines of subtitle and the space before the first section. */
  header: 72,
  /** The height of the title line of the sheet and of the title line of each section. */
  titleLine: 28,
  sectionLine: 18,
  sectionTitle: 24,
  line: 15,
  sectionGap: 12,
  /** The space for the bullet before each item. */
  indent: 12,
  /** The space above, the notice line and the signature line. */
  footer: 40,
  fontSize: { title: 20, subtitle: 11, section: 13, body: 11, footer: 9.5 },
} as const

/** Comes before the first line of each item. */
export const BULLET = '•'

/** When not everything fits, a text starts with up to 3 lines. The other limits are only for many open goals. */
const LINE_LIMITS = [3, 2, 1]

const CONTENT_WIDTH = PAGE.width - 2 * PAGE.margin
const ITEM_WIDTH = (CONTENT_WIDTH - PAGE.indent) / PAGE.fontSize.body

export type PageItem = {
  id: string
  lines: string[]
  question: string[]
  /** The text was cut, and the last line ends with an ellipsis. */
  truncated: boolean
}

export type PageSection = {
  id: SummarySectionId
  title: string
  items: PageItem[]
  /** Has lines only when the section has no items. */
  empty: string[]
  /** How many items of this section were left off the page. */
  omitted: number
  /** The text that says so at the end of the section. */
  more: string | null
}

export type SummaryPage = {
  title: string
  subtitle: string[]
  sections: PageSection[]
  /** How many items were left off, across all sections. */
  omitted: number
  /** How many items are shown only in part. */
  truncated: number
  /** Null when the page has the whole summary. */
  notice: string | null
  signature: string
}

export type PageTexts = {
  more: (omitted: number) => string
  notice: (omitted: number, truncated: number) => string
}

const itemLines = ({ lines, question }: PageItem) => lines.length + question.length
const sum = (numbers: readonly number[]) => numbers.reduce((total, n) => total + n, 0)

function fitItem({ id, text, question }: SummaryItem, limit: number): PageItem {
  const { lines, truncated } = wrapLines(text, ITEM_WIDTH, limit)
  return {
    id,
    lines,
    question: question === null ? [] : wrapLines(question, ITEM_WIDTH).lines,
    truncated,
  }
}

type SectionFit = {
  section: SummarySection
  empty: string[]
  items: PageItem[]
  /** The next item did not fit. No other item of the section goes in, so that none is skipped in the middle. */
  full: boolean
}

/** The line that says how many were left off also takes up space. */
const sectionLines = ({ section, empty, items }: SectionFit) =>
  empty.length + sum(items.map(itemLines)) + (items.length < section.items.length ? 1 : 0)

const emptyFits = (sections: readonly SummarySection[]): SectionFit[] =>
  sections.map((section) => ({
    section,
    empty: section.items.length > 0 ? [] : wrapLines(section.empty, ITEM_WIDTH).lines,
    items: [],
    full: false,
  }))

/** Everything, without cutting any text. Null if it does not fit. */
function fitWhole(sections: readonly SummarySection[], space: number): SectionFit[] | null {
  const choices = emptyFits(sections)
  let lines = sum(choices.map(({ empty }) => empty.length))
  for (const choice of choices)
    for (const item of choice.section.items) {
      // Stops at the first extra line, without breaking hundreds of long texts for nothing.
      const ready = fitItem(item, space + 1)
      lines += itemLines(ready)
      if (lines > space) return null
      choice.items.push(ready)
    }
  return choices
}

/**
 * Chooses what goes in. Each section keeps its order and shows at least how many items it has. First go one
 * example of what worked, the count of days and the open goals. Then one item from each section at a time,
 * until the page is full.
 */
function fitWithLimit(
  sections: readonly SummarySection[],
  space: number,
  limit: number,
): SectionFit[] {
  const choices = emptyFits(sections)
  let lines = sum(choices.map(sectionLines))

  const add = (choice: SectionFit): boolean => {
    const item = choice.section.items[choice.items.length]
    if (choice.full || !item) return false
    const before = sectionLines(choice)
    choice.items.push(fitItem(item, limit))
    const after = lines - before + sectionLines(choice)
    if (after > space) {
      choice.items.pop()
      choice.full = true
      return false
    }
    lines = after
    return true
  }

  for (const choice of choices) {
    const { id, items } = choice.section
    const first = id === 'worked' ? 1 : items.filter(({ priority }) => priority).length
    for (let i = 0; i < first; i++) add(choice)
  }
  let added = true
  while (added) added = choices.map(add).some(Boolean)
  return choices
}

const missesPriority = ({ section, items }: SectionFit) =>
  section.items.slice(items.length).some(({ priority }) => priority)

/** Gives the spare lines to the texts that were cut, one at a time for each, in page order. */
function fillSpareLines(choices: readonly SectionFit[], space: number): void {
  let spare = space - sum(choices.map(sectionLines))
  let grew = true
  while (spare > 0 && grew) {
    grew = false
    for (const { section, items } of choices)
      for (const [i, item] of items.entries()) {
        if (spare === 0) return
        if (!item.truncated) continue
        items[i] = fitItem(section.items[i]!, item.lines.length + 1)
        spare--
        grew = true
      }
  }
}

function fitSections(sections: readonly SummarySection[], space: number): SectionFit[] {
  let choices = fitWhole(sections, space)
  if (choices) return choices
  for (const limit of LINE_LIMITS) {
    choices = fitWithLimit(sections, space, limit)
    if (!choices.some(missesPriority)) break
  }
  fillSpareLines(choices!, space)
  return choices!
}

/**
 * The page that the preview shows and the PDF prints. The same summary always gives the same page, on any
 * device, because the math does not measure the letters on the screen.
 */
export function paginateSummary(summary: Summary, texts: PageTexts): SummaryPage {
  const height = PAGE.height - 2 * PAGE.margin - PAGE.header - PAGE.footer
  const space = Math.floor(
    (height - summary.sections.length * (PAGE.sectionTitle + PAGE.sectionGap)) / PAGE.line,
  )

  const sections = fitSections(summary.sections, space).map(
    ({ section, empty, items }): PageSection => {
      const omitted = section.items.length - items.length
      const more = omitted > 0 ? texts.more(omitted) : null
      return { id: section.id, title: section.title, items, empty, omitted, more }
    },
  )
  const omitted = sum(sections.map((section) => section.omitted))
  const truncated = sections.flatMap(({ items }) => items).filter((item) => item.truncated).length

  return {
    title: summary.title,
    subtitle: wrapLines(summary.subtitle, CONTENT_WIDTH / PAGE.fontSize.subtitle, 2).lines,
    sections,
    omitted,
    truncated,
    notice: omitted + truncated > 0 ? texts.notice(omitted, truncated) : null,
    signature: summary.signature,
  }
}

/** How much of the sheet the page takes up, with the margins. Never more than `PAGE.height`. */
export function pageHeight({ sections }: SummaryPage): number {
  const lines = sum(
    sections.map(
      ({ items, empty, more }) => sum(items.map(itemLines)) + empty.length + (more ? 1 : 0),
    ),
  )
  return (
    2 * PAGE.margin +
    PAGE.header +
    PAGE.footer +
    sections.length * (PAGE.sectionTitle + PAGE.sectionGap) +
    lines * PAGE.line
  )
}
