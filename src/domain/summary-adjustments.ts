import { toSingleLine } from './lines'
import type { SummaryItem, Summary, SummarySection } from './summary'

// O que a família muda ou esconde vale só para o resumo. Nada aqui recebe nem devolve um registro, uma
// meta ou um apoio: não há como o diário mudar por este caminho.

export type ItemEdit = {
  text: string
  /** Os `facts` do item quando a família escreveu. */
  facts: string
}

/** Por id do item. Um item que saiu do período ou de uma seção desligada mantém o ajuste para quando voltar. */
export type SummaryAdjustments = {
  hiddenIds: readonly string[]
  edits: Readonly<Record<string, ItemEdit>>
}

export const NO_ADJUSTMENTS: SummaryAdjustments = { hiddenIds: [], edits: {} }

export type AdjustedItem = SummaryItem & {
  hidden: boolean
  /**
   * `stale`: os fatos mudaram depois da edição, como a contagem de outro período. O item volta ao texto
   * original, para o resumo não dizer o que já não é verdade.
   */
  edit: 'none' | 'in_use' | 'stale'
}

export type AdjustedSummary = {
  /** O que vai para a página e para o texto completo. */
  summary: Summary
  /** Todos os itens, com os escondidos, para a família poder voltar atrás. */
  sections: (Omit<SummarySection, 'items'> & { items: AdjustedItem[] })[]
  hiddenCount: number
  /** Quantos itens à vista voltaram ao texto original. */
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

/** Escrever de novo o texto original é o mesmo que não editar. Um texto em branco não muda nada. */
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
 * Aplica os ajustes sobre o que `buildSummary` devolveu, sem mudar o original. A pergunta de uma meta em
 * aberto continua como está. `emptyText` é o que a primeira seção diz quando todos os exemplos foram
 * escondidos: “não há exemplos registrados” seria falso. As outras seções, nesse caso, saem da página.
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
