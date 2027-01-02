import { describe, expect, it } from 'vitest'

import {
  adjustSummary,
  editItem,
  hideItem,
  showItem,
  NO_ADJUSTMENTS,
  clearEdit,
  type SummaryAdjustments,
} from './summary-adjustments'
import { summaryText, type SummaryItem, type Summary, type SummarySectionId } from './summary'

const item = (id: string, text = `Fato ${id}`, others: Partial<SummaryItem> = {}) => ({
  id,
  text,
  facts: text,
  question: null,
  priority: false,
  ...others,
})
const section = (id: SummarySectionId, items: SummaryItem[]) => ({
  id,
  title: id,
  empty: `${id} vazio`,
  items,
})
const summary = (count = '3 dias'): Summary => ({
  title: 'Reunião',
  subtitle: 'Léo',
  sections: [
    section('worked', [item('f1'), item('f2')]),
    section('days', [item('count', count), item('d1')]),
    section('incidents', []),
    section('goals', [item('m1', 'Meta', { question: 'Como saber?', priority: true })]),
  ],
  signature: 'Família',
})
const freeze = <T>(value: T): T => {
  if (typeof value === 'object' && value !== null) {
    Object.values(value).forEach(freeze)
    Object.freeze(value)
  }
  return value
}
const adjust = (adjustments: SummaryAdjustments, original = summary()) =>
  adjustSummary(freeze(original), freeze(adjustments), 'Nenhum exemplo')
const edit = (id: string, original: string, next: string, adjustments = NO_ADJUSTMENTS) =>
  editItem(adjustments, { id, facts: original }, original, next)

it('without adjustments, the summary is the same', () => {
  expect(summaryText(adjust(NO_ADJUSTMENTS).summary)).toBe(summaryText(summary()))
})

describe('hide', () => {
  it('takes the item out of the summary and keeps it in the list for the family, to allow going back', () => {
    const adjustments = hideItem(NO_ADJUSTMENTS, 'd1')
    const { summary: next, sections, hiddenCount } = adjust(adjustments)
    expect(summaryText(next)).not.toContain('Fato d1')
    expect(summaryText(next)).toContain('3 dias')
    expect(sections[1]!.items.map(({ id, hidden }) => [id, hidden])).toEqual([
      ['count', false],
      ['d1', true],
    ])
    expect(hiddenCount).toBe(1)
    expect(showItem(adjustments, 'd1')).toEqual(NO_ADJUSTMENTS)
  })

  it('hiding all the items of a section takes it off the page, without saying that there are no entries', () => {
    const { summary: next } = adjust(hideItem(NO_ADJUSTMENTS, 'm1'))
    expect(next.sections.map(({ id }) => id)).toEqual(['worked', 'days', 'incidents'])
    expect(next.sections[2]!.empty).toBe('incidents vazio')
  })

  it('“O que funcionou” still comes first, even with all the examples hidden', () => {
    const { summary: next } = adjust(hideItem(hideItem(NO_ADJUSTMENTS, 'f1'), 'f2'))
    expect(next.sections[0]).toMatchObject({ id: 'worked', items: [], empty: 'Nenhum exemplo' })
  })

  it('an item that is not in this period is not counted', () => {
    expect(adjust(hideItem(NO_ADJUSTMENTS, 'from-another-period')).hiddenCount).toBe(0)
  })
})

describe('edit', () => {
  it('replaces the text only in the summary, on one line, and keeps the question of the goal', () => {
    const { summary: next, sections } = adjust(edit('m1', 'Meta', ' Meta\ncom outras palavras '))
    expect(summaryText(next)).toContain('• Meta com outras palavras\n  Como saber?')
    expect(sections[3]!.items[0]!.edit).toBe('in_use')
  })

  it('writing the original text again undoes the edit', () => {
    const edited = edit('d1', 'Fato d1', 'Outro')
    expect(edit('d1', 'Fato d1', 'Fato d1 ', edited)).toEqual(NO_ADJUSTMENTS)
    expect(clearEdit(edited, 'd1')).toEqual(NO_ADJUSTMENTS)
  })

  it('a blank text changes nothing', () => {
    expect(edit('d1', 'Fato d1', ' \n ')).toBe(NO_ADJUSTMENTS)
  })

  it('goes out of use when the facts change, reports it and comes back if they come back', () => {
    const adjustments = edit('count', '3 dias', 'Três dias inteiros')
    const other = adjust(adjustments, summary('9 dias'))
    expect(summaryText(other.summary)).toContain('9 dias')
    expect(summaryText(other.summary)).not.toContain('Três dias inteiros')
    expect(other.staleCount).toBe(1)
    expect(adjust(hideItem(adjustments, 'count'), summary('9 dias')).staleCount).toBe(0)

    const reverted = adjust(adjustments)
    expect(summaryText(reverted.summary)).toContain('Três dias inteiros')
    expect(reverted.staleCount).toBe(0)
  })
})
