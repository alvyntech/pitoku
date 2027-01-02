import { useEffect, useState } from 'react'

import { usePerfil } from '@/features/perfil/PortaDoPerfil'

/**
 * A lista de metas ou de apoios do perfil. Quem usa guarda no banco e só então muda a lista, sem ler
 * tudo de novo: uma leitura que falhasse depois de guardar pareceria um erro ao guardar, e tentar de
 * novo duplicaria.
 */
export function useListaDoPlano<Item extends { id: string }>(repositorio: {
  list: (perfilId: string) => Promise<Item[]>
}) {
  const { id: perfilId } = usePerfil()
  const [itens, setItens] = useState<Item[] | 'failure' | null>(null)
  const [tentativa, setTentativa] = useState(0)

  useEffect(() => {
    let montado = true
    repositorio.list(perfilId).then(
      (lista) => montado && setItens(lista),
      () => montado && setItens('failure'),
    )
    return () => {
      montado = false
    }
  }, [repositorio, perfilId, tentativa])

  const mudar = (mudanca: (lista: Item[]) => Item[]) =>
    setItens((atual) => (Array.isArray(atual) ? mudanca(atual) : atual))

  return {
    perfilId,
    /** Nulo enquanto lê. */
    itens,
    lerDeNovo: () => setTentativa((anterior) => anterior + 1),
    acrescentar: (item: Item) => mudar((lista) => [...lista, item]),
    trocar: (id: string, novo: Partial<Item>) =>
      mudar((lista) => lista.map((item) => (item.id === id ? { ...item, ...novo } : item))),
  }
}
