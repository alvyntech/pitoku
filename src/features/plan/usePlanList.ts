import { useEffect, useState } from 'react'

import { useProfile } from '@/features/profile/ProfileGate'

/**
 * A lista de metas ou de apoios do perfil. Quem usa guarda no banco e só então muda a lista, sem ler
 * tudo de novo: uma leitura que falhasse depois de guardar pareceria um erro ao guardar, e tentar de
 * novo duplicaria.
 */
export function usePlanList<Item extends { id: string }>(repository: {
  list: (profileId: string) => Promise<Item[]>
}) {
  const { id: profileId } = useProfile()
  const [items, setItems] = useState<Item[] | 'failure' | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let mounted = true
    repository.list(profileId).then(
      (list) => mounted && setItems(list),
      () => mounted && setItems('failure'),
    )
    return () => {
      mounted = false
    }
  }, [repository, profileId, attempt])

  const change = (update: (list: Item[]) => Item[]) =>
    setItems((current) => (Array.isArray(current) ? update(current) : current))

  return {
    profileId,
    /** Nulo enquanto lê. */
    items,
    reload: () => setAttempt((previous) => previous + 1),
    add: (item: Item) => change((list) => [...list, item]),
    replace: (id: string, next: Partial<Item>) =>
      change((list) => list.map((item) => (item.id === id ? { ...item, ...next } : item))),
  }
}
