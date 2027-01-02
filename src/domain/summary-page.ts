import { wrapLines } from './lines'
import type { SummaryItem, Summary, SummarySection, SummarySectionId } from './summary'

/**
 * As medidas da folha A4, em pontos. A prévia e o PDF usam estes valores e não quebram as linhas de
 * novo: é o que garante uma página só, com o mesmo conteúdo nos dois.
 */
export const PAGE = {
  width: 595,
  height: 842,
  margin: 40,
  /** O título, até duas linhas de subtítulo e o respiro até a primeira seção. */
  header: 72,
  /** A altura da linha do título da folha e a do título de cada seção. */
  titleLine: 28,
  sectionLine: 18,
  sectionTitle: 24,
  line: 15,
  sectionGap: 12,
  /** O espaço do marcador antes de cada item. */
  indent: 12,
  /** O respiro, a linha do aviso e a da assinatura. */
  footer: 40,
  fontSize: { title: 20, subtitle: 11, section: 13, body: 11, footer: 9.5 },
} as const

/** Vem antes da primeira linha de cada item. */
export const BULLET = '•'

/** Quando não cabe tudo, um texto começa com até 3 linhas. Os outros limites só servem a muitas metas em aberto. */
const LINE_LIMITS = [3, 2, 1]

const CONTENT_WIDTH = PAGE.width - 2 * PAGE.margin
const ITEM_WIDTH = (CONTENT_WIDTH - PAGE.indent) / PAGE.fontSize.body

export type PageItem = {
  id: string
  lines: string[]
  question: string[]
  /** O texto foi cortado, e a última linha termina em reticências. */
  truncated: boolean
}

export type PageSection = {
  id: SummarySectionId
  title: string
  items: PageItem[]
  /** Só tem linhas quando a seção não tem itens. */
  empty: string[]
  /** Quantos itens desta seção ficaram fora da página. */
  omitted: number
  /** O texto que diz isso no fim da seção. */
  more: string | null
}

export type SummaryPage = {
  title: string
  subtitle: string[]
  sections: PageSection[]
  /** Quantos itens ficaram fora, somando as seções. */
  omitted: number
  /** Quantos itens aparecem só em parte. */
  truncated: number
  /** Nulo quando a página traz o resumo inteiro. */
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
  /** O próximo item não coube. Nenhum outro da seção entra, para não pular itens no meio. */
  full: boolean
}

/** A linha que diz quantos ficaram fora também ocupa espaço. */
const sectionLines = ({ section, empty, items }: SectionFit) =>
  empty.length + sum(items.map(itemLines)) + (items.length < section.items.length ? 1 : 0)

const emptyFits = (sections: readonly SummarySection[]): SectionFit[] =>
  sections.map((section) => ({
    section,
    empty: section.items.length > 0 ? [] : wrapLines(section.empty, ITEM_WIDTH).lines,
    items: [],
    full: false,
  }))

/** Tudo, sem cortar nenhum texto. Nulo se não couber. */
function fitWhole(sections: readonly SummarySection[], space: number): SectionFit[] | null {
  const choices = emptyFits(sections)
  let lines = sum(choices.map(({ empty }) => empty.length))
  for (const choice of choices)
    for (const item of choice.section.items) {
      // Para na primeira linha a mais, sem quebrar centenas de textos longos à toa.
      const ready = fitItem(item, space + 1)
      lines += itemLines(ready)
      if (lines > space) return null
      choice.items.push(ready)
    }
  return choices
}

/**
 * Escolhe o que entra. Cada seção mantém a ordem e mostra ao menos quantos itens tem. Primeiro entram um
 * exemplo do que funcionou, a contagem dos dias e as metas em aberto. Depois, um item de cada seção por
 * vez, até a página encher.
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

/** Devolve as linhas que sobraram aos textos cortados, uma por vez para cada, na ordem da página. */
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
 * A página que a prévia mostra e o PDF imprime. O mesmo resumo dá sempre a mesma página, em qualquer
 * aparelho, porque a conta não mede a letra na tela.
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

/** Quanto da folha a página ocupa, com as margens. Nunca passa de `PAGE.altura`. */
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
