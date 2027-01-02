import { toSingleLine } from './lines'
import type { SummaryItem, Summary, SummarySection } from './summary'

// What the family changes or hides applies only to the summary. Nothing here receives or returns an entry, a
// goal or a support: there is no way for the diary to change through this path.

export type ItemEdit = {
  text: string
  /** The `facts` of the item when the family wrote the text. */
  facts: string
}

/**
 * By item id. An item that left the period, or is in a section turned off, keeps its adjustment for when it
 * returns.
 */
export type SummaryAdjustments = {
  hiddenIds: readonly string[]
  edits: Readonly<Record<string, ItemEdit>>
}

export const NO_ADJUSTMENTS: SummaryAdjustments = { hiddenIds: [], edits: {} }

export type AdjustedItem = SummaryItem & {
  hidden: boolean
  /**
   * `stale`: the facts changed after the edit, such as the count of another period. The item goes back to the
   * original text, so that the summary does not say what is no longer true.
   */
  edit: 'none' | 'in_use' | 'stale'
}

export type AdjustedSummary = {
  /** What goes to the page and to the full text. */
  summary: Summary
  /** Every item, including the hidden ones, so that the family can undo it. */
  sections: (Omit<SummarySection, 'items'> & { items: AdjustedItem[] })[]
  hiddenCount: number
  /** How many visible items went back to the original text. */
  staleCount: number
}

export const hideItem = (adjustments: SummaryAdjustments, id: string): SummaryAdjustments => ({
  ...adjustments,
  hiddenIds: [...adjustments.hiddenIds.filter((other) => other !== id), id],
})

export const showItem = (adjustments: SummaryAdjustments, id: string): SummaryAdjustments => ({
  ...adjustments,
  hiddenIds: adjustments.hiddenIds.filter((other) => other !== id),
})

export function clearEdit(adjustments: SummaryAdjustments, id: string): SummaryAdjustments {
  const { [id]: _, ...edits } = adjustments.edits
  return { ...adjustments, edits }
}

/** Writing the original text again is the same as not editing. A blank text changes nothing. */
export function editItem(
  adjustments: SummaryAdjustments,
  item: Pick<SummaryItem, 'id' | 'facts'>,
  original: string,
  next: string,
): SummaryAdjustments {
  const text = toSingleLine(next)
  if (text === '') return adjustments
  if (text === original) return clearEdit(adjustments, item.id)
  return { ...adjustments, edits: { ...adjustments.edits, [item.id]: { text, facts: item.facts } } }
}

/**
 * Applies the adjustments to what `buildSummary` returned, without changing the original. The question of an
 * open goal stays as it is. `emptyText` is what the first section says when every example was hidden: “there
 * are no recorded examples” would be false. The other sections, in that case, leave the page.
 */
export function adjustSummary(
  original: Summary,
  { hiddenIds, edits }: SummaryAdjustments,
  emptyText: string,
): AdjustedSummary {
  const hiddenSet = new Set(hiddenIds)
  const sections = original.sections.map((section) => ({
    ...section,
    items: section.items.map((item): AdjustedItem => {
      const made = Object.hasOwn(edits, item.id) ? edits[item.id] : undefined
      const inUse = made?.facts === item.facts
      return {
        ...item,
        text: made && inUse ? made.text : item.text,
        hidden: hiddenSet.has(item.id),
        edit: !made ? 'none' : inUse ? 'in_use' : 'stale',
      }
    }),
  }))
  const all = sections.flatMap(({ items }) => items)

  return {
    summary: {
      ...original,
      sections: sections.flatMap(({ items, ...section }) => {
        const kept = items.filter(({ hidden }) => !hidden)
        if (items.length === 0 || kept.length > 0) return [{ ...section, items: kept }]
        return section.id === 'worked' ? [{ ...section, items: [], empty: emptyText }] : []
      }),
    },
    sections,
    hiddenCount: all.filter(({ hidden }) => hidden).length,
    staleCount: all.filter(({ hidden, edit }) => !hidden && edit === 'stale').length,
  }
}
