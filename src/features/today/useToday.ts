import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router'
import { useCallback, useEffect, useRef, useState, type SetStateAction } from 'react'
import { AppState } from 'react-native'

import type { RemovedEntry } from '@/data/repositories/entries'
import { dateOf, type IsoDate } from '@/domain/date'
import type { Entry } from '@/domain/entry'
import { useRepositories } from '@/features/database/useRepositories'
import { useProfile } from '@/features/profile/ProfileGate'

const RECENT_COUNT = 3

type Notice =
  | { type: 'saved'; entry: Entry }
  | { type: 'alreadySaved'; date: IsoDate }
  /**
   * What was removed from the database stays only here, in memory, until the notice closes or
   * another entry is saved.
   */
  | { type: 'undone'; removed: RemovedEntry }
  | { type: 'restored' }
type Failure = 'loadFailed' | 'alreadySaved' | 'saveFailed' | 'undoFailed' | 'restoreFailed'
type Lists = { waiting: Entry[]; recent: Entry[] }

const currentDay = () => dateOf(new Date())

/** The selected day, the entries of the Today screen and the full day, which is saved without a form. */
export function useToday() {
  const { id: profileId } = useProfile()
  const { entries } = useRepositories()
  const [day, setDay] = useState<{ today: IsoDate; selected: IsoDate | null }>(() => ({
    today: currentDay(),
    selected: null,
  }))
  const [lists, setLists] = useState<Lists | null>(null)
  const [notice, setNotice] = useState<Notice | null>(null)
  const [failure, setFailure] = useState<Failure | null>(null)
  const lastLoad = useRef(0)
  const saving = useRef(false)
  const date = day.selected ?? day.today
  // The form comes back here with the id of what it saved.
  const { saved } = useLocalSearchParams<{ saved?: string }>()
  const router = useRouter()

  const load = useCallback(async () => {
    const loadId = ++lastLoad.current
    // An older read that finishes later must not bring back what has already changed.
    const isCurrent = () => loadId === lastLoad.current
    try {
      const [waiting, recent] = await Promise.all([
        entries.list(profileId, { waiting: true }),
        entries.list(profileId, { limit: RECENT_COUNT }),
      ])
      if (!isCurrent()) return
      setLists({ waiting, recent })
      setFailure((current) => (current === 'loadFailed' ? null : current))
    } catch {
      if (isCurrent()) setFailure('loadFailed')
    }
  }, [profileId, entries])

  /** The read error stays: only a read that works removes it. */
  const closeNotice = useCallback(() => {
    setNotice(null)
    setFailure((current) => (current === 'loadFailed' ? current : null))
  }, [])

  /** If the day changed, the date chosen before no longer applies. */
  const refresh = useCallback(() => {
    const today = currentDay()
    setDay((current) => (current.today === today ? current : { today, selected: null }))
    void load()
  }, [load])

  // On coming back to the screen, another one may have changed the entries. On leaving, the notice
  // loses its meaning.
  useFocusEffect(
    useCallback(() => {
      let midnight: ReturnType<typeof setTimeout>
      const waitForMidnight = () => {
        const now = new Date()
        const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
        midnight = setTimeout(() => {
          refresh()
          waitForMidnight()
        }, tomorrow.getTime() - now.getTime())
      }
      refresh()
      waitForMidnight()
      return () => {
        clearTimeout(midnight)
        closeNotice()
      }
    }, [refresh, closeNotice]),
  )

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh()
    })
    return () => subscription.remove()
  }, [refresh])

  useEffect(() => {
    if (!saved) return
    let mounted = true
    entries.byId(saved).then(
      (entry) => {
        if (!mounted) return
        if (entry) setNotice({ type: 'saved', entry })
        // Without this, recreating the screen later would confirm again.
        router.setParams({ saved: undefined })
      },
      () => undefined, // It is already saved. Only the notice does not appear.
    )
    return () => {
      mounted = false
    }
  }, [saved, entries, router])

  /** One write at a time: two quick presses do not save the same day twice. */
  async function write(onFailure: Failure, action: () => Promise<SetStateAction<Notice | null>>) {
    if (saving.current) return
    saving.current = true
    setFailure(null)
    try {
      setNotice(await action())
      await load()
    } catch {
      setFailure(onFailure)
    } finally {
      saving.current = false
    }
  }

  const saveFullDay = () =>
    write('saveFailed', async () => {
      if (await entries.hasFullDay(profileId, date)) {
        if (notice?.type !== 'undone') return { type: 'alreadySaved', date }
        // Nothing was saved: “Trazer de volta” stays, and the message appears next to it.
        setFailure('alreadySaved')
        return (current) => current
      }
      const entry = await entries.create(profileId, { type: 'full_day', date })
      return { type: 'saved', entry }
    })

  const undo = (entry: Entry) =>
    write('undoFailed', async () => ({
      type: 'undone',
      removed: await entries.remove(entry.id),
    }))

  const restore = (removed: RemovedEntry) =>
    write('restoreFailed', async () => {
      await entries.restore(removed)
      return { type: 'restored' }
    })

  return {
    date,
    today: day.today,
    selectDate: (selected: IsoDate) =>
      setDay(({ today }) => ({ today, selected: selected < today ? selected : null })),
    lists,
    notice,
    closeNotice,
    failure,
    load,
    saveFullDay,
    undo,
    restore,
  }
}
