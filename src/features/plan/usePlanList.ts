import { useEffect, useState } from 'react'

import { useProfile } from '@/features/profile/ProfileGate'

/**
 * The list of goals or supports of the profile. The caller saves to the database and only then
 * changes the list, without reading everything again: a read that failed after saving would look
 * like an error in saving, and trying again would create a duplicate.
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
    /** Null while reading. */
    items,
    reload: () => setAttempt((previous) => previous + 1),
    add: (item: Item) => change((list) => [...list, item]),
    replace: (id: string, next: Partial<Item>) =>
      change((list) => list.map((item) => (item.id === id ? { ...item, ...next } : item))),
  }
}
