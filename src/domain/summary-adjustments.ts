import { emUmaLinha } from './lines'
import type { ItemDoResumo, Resumo, SecaoDoResumo } from './summary'

// O que a família muda ou esconde vale só para o resumo. Nada aqui recebe nem devolve um registro, uma
// meta ou um apoio: não há como o diário mudar por este caminho.

export type EdicaoDoItem = {
  texto: string
  /** Os `fatos` do item quando a família escreveu. */
  fatos: string
}

/** Por id do item. Um item que saiu do período ou de uma seção desligada mantém o ajuste para quando voltar. */
export type AjustesDoResumo = {
  escondidos: readonly string[]
  edicoes: Readonly<Record<string, EdicaoDoItem>>
}

export const SEM_AJUSTES: AjustesDoResumo = { escondidos: [], edicoes: {} }

export type ItemAjustado = ItemDoResumo & {
  escondido: boolean
  /**
   * `antiga`: os fatos mudaram depois da edição, como a contagem de outro período. O item volta ao texto
   * original, para o resumo não dizer o que já não é verdade.
   */
  edicao: 'nenhuma' | 'em_uso' | 'antiga'
}

export type ResumoAjustado = {
  /** O que vai para a página e para o texto completo. */
  resumo: Resumo
  /** Todos os itens, com os escondidos, para a família poder voltar atrás. */
  secoes: (Omit<SecaoDoResumo, 'itens'> & { itens: ItemAjustado[] })[]
  escondidos: number
  /** Quantos itens à vista voltaram ao texto original. */
  antigas: number
}

export const esconderItem = (ajustes: AjustesDoResumo, id: string): AjustesDoResumo => ({
  ...ajustes,
  escondidos: [...ajustes.escondidos.filter((outro) => outro !== id), id],
})

export const mostrarItem = (ajustes: AjustesDoResumo, id: string): AjustesDoResumo => ({
  ...ajustes,
  escondidos: ajustes.escondidos.filter((outro) => outro !== id),
})

export function tirarEdicao(ajustes: AjustesDoResumo, id: string): AjustesDoResumo {
  const { [id]: _, ...edicoes } = ajustes.edicoes
  return { ...ajustes, edicoes }
}

/** Escrever de novo o texto original é o mesmo que não editar. Um texto em branco não muda nada. */
export function editarItem(
  ajustes: AjustesDoResumo,
  item: Pick<ItemDoResumo, 'id' | 'fatos'>,
  original: string,
  novo: string,
): AjustesDoResumo {
  const texto = emUmaLinha(novo)
  if (texto === '') return ajustes
  if (texto === original) return tirarEdicao(ajustes, item.id)
  return { ...ajustes, edicoes: { ...ajustes.edicoes, [item.id]: { texto, fatos: item.fatos } } }
}

/**
 * Aplica os ajustes sobre o que `montarResumo` devolveu, sem mudar o original. A pergunta de uma meta em
 * aberto continua como está. `semItens` é o que a primeira seção diz quando todos os exemplos foram
 * escondidos: “não há exemplos registrados” seria falso. As outras seções, nesse caso, saem da página.
 */
export function ajustarResumo(
  original: Resumo,
  { escondidos, edicoes }: AjustesDoResumo,
  semItens: string,
): ResumoAjustado {
  const fora = new Set(escondidos)
  const secoes = original.secoes.map((secao) => ({
    ...secao,
    itens: secao.itens.map((item): ItemAjustado => {
      const feita = Object.hasOwn(edicoes, item.id) ? edicoes[item.id] : undefined
      const emUso = feita?.fatos === item.fatos
      return {
        ...item,
        texto: feita && emUso ? feita.texto : item.texto,
        escondido: fora.has(item.id),
        edicao: !feita ? 'nenhuma' : emUso ? 'em_uso' : 'antiga',
      }
    }),
  }))
  const todos = secoes.flatMap(({ itens }) => itens)

  return {
    resumo: {
      ...original,
      secoes: secoes.flatMap(({ itens, ...secao }) => {
        const ficam = itens.filter(({ escondido }) => !escondido)
        if (itens.length === 0 || ficam.length > 0) return [{ ...secao, itens: ficam }]
        return secao.id === 'funcionou' ? [{ ...secao, itens: [], vazio: semItens }] : []
      }),
    },
    secoes,
    escondidos: todos.filter(({ escondido }) => escondido).length,
    antigas: todos.filter(({ escondido, edicao }) => !escondido && edicao === 'antiga').length,
  }
}
