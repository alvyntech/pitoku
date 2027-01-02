import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router'
import { useCallback, useEffect, useRef, useState } from 'react'
import { AppState } from 'react-native'

import type { RemovedEntry } from '@/data/repositories/entries'
import { dateOf, type IsoDate } from '@/domain/date'
import type { Support } from '@/domain/plan'
import type { Entry, EntryVersion } from '@/domain/entry'
import { useRepositories } from '@/features/database/useRepositories'

type Loaded = { entry: Entry | null; versions: EntryVersion[]; supports: Support[] }
type Failure = 'loadFailed' | 'markFailed' | 'undoFailed' | 'removeFailed' | 'restoreFailed'
type Notice = 'checked' | 'undone' | 'edited' | 'removed' | 'restored'

const MISSING: Loaded = { entry: null, versions: [], supports: [] }

/**
 * An entry, its previous versions and what can be done with it.
 *
 * Deleting removes everything from the database at once. What was removed stays only here, in
 * memory, until the person leaves the screen or closes the notice. That way, if the app closes
 * first, there is also nothing left to delete later.
 */
export function useEntry(id: string) {
  const { entries, supports } = useRepositories()
  const router = useRouter()
  // The edit screen comes back here with this when it saved a change.
  const { edited } = useLocalSearchParams<{ edited?: string }>()
  const [loaded, setLoaded] = useState<Loaded | null>(null)
  const [failure, setFailure] = useState<Failure | null>(null)
  const [notice, setNotice] = useState<Notice | null>(null)
  const [removed, setRemoved] = useState<RemovedEntry | null>(null)
  const [today, setToday] = useState(() => dateOf(new Date()))
  const writing = useRef(false)
  const lastLoad = useRef(0)

  const load = useCallback(async () => {
    const loadId = ++lastLoad.current
    // An older read that finishes later must not bring back what has already changed.
    const isCurrent = () => loadId === lastLoad.current
    try {
      const entry = await entries.byId(id)
      const next = entry
        ? {
            entry,
            versions: await entries.versions(id),
            // Including the archived ones: even so, they were the ones that helped.
            supports: await supports.list(entry.profileId),
          }
        : MISSING
      if (!isCurrent()) return
      setLoaded(next)
      setFailure(null)
    } catch {
      if (isCurrent()) setFailure('loadFailed')
    }
  }, [supports, id, entries])

  const closeNotice = useCallback(() => {
    setNotice(null)
    setRemoved(null)
    setFailure((current) => (current === 'loadFailed' ? current : null))
  }, [])

  // When coming back from editing, the entry has changed. When leaving, the notice and Undo lose
  // their meaning.
  useFocusEffect(
    useCallback(() => {
      void load()
      return closeNotice
    }, [closeNotice, load]),
  )

  useEffect(() => {
    if (!edited) return
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setNotice('edited')
    // Without this, recreating the screen later would confirm again.
    router.setParams({ edited: undefined })
  }, [edited, router])

  // Anyone who comes back to the app the next day marks the reply with the right day.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') setToday(dateOf(new Date()))
    })
    return () => subscription.remove()
  }, [])

  /** The entry is gone from the database. No read can say otherwise, not even one in progress. */
  function clearScreen() {
    lastLoad.current++
    setLoaded(MISSING)
    setFailure(null)
  }

  /** One write at a time: two quick presses do not create two versions. */
  async function write(
    action: () => Promise<unknown>,
    done: Notice,
    onFailure: Failure,
    refresh: () => void | Promise<void> = load,
  ) {
    if (writing.current) return
    writing.current = true
    setFailure(null)
    try {
      await action()
      setNotice(done)
      await refresh()
    } catch {
      setFailure(onFailure)
    } finally {
      writing.current = false
    }
  }

  return {
    loaded,
    today,
    failure,
    notice,
    canRestore: removed !== null,
    closeNotice,
    load,
    markReplied: (repliedOn: IsoDate) =>
      write(() => entries.edit(id, { repliedOn }), 'checked', 'markFailed'),
    undoReply: () => write(() => entries.edit(id, { waiting: true }), 'undone', 'undoFailed'),
    remove: () =>
      write(
        async () => setRemoved(await entries.remove(id)),
        'removed',
        'removeFailed',
        clearScreen,
      ),
    restore: () =>
      write(
        async () => {
          if (!removed) return
          await entries.restore(removed)
          setRemoved(null)
          // Until the read finishes, the screen does not know what is in the database.
          setLoaded(null)
        },
        'restored',
        'restoreFailed',
      ),
  }
}
