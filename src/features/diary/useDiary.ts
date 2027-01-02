import { useFocusEffect } from 'expo-router'
import { useCallback, useMemo, useRef, useState } from 'react'

import { dateOf, type IsoDate } from '@/domain/date'
import { groupByDay } from '@/domain/diary'
import type { Entry, EntryType } from '@/domain/entry'
import { useRepositories } from '@/features/database/useRepositories'
import { useProfile } from '@/features/profile/ProfileGate'

export type DiaryFilter = { type: EntryType | null; waiting: boolean }

const NO_FILTER: DiaryFilter = { type: null, waiting: false }

/** Os registros que passam pelos filtros. Lê de novo a cada volta para a tela. */
export function useDiary() {
  const { id: profileId } = useProfile()
  const { entries } = useRepositories()
  const [filter, setFilter] = useState(NO_FILTER)
  const [loaded, setLoaded] = useState<{
    entries: Entry[]
    today: IsoDate
    filter: DiaryFilter
  } | null>(null)
  const [loadFailed, setLoadFailed] = useState(false)
  const lastLoad = useRef(0)

  const load = useCallback(async () => {
    const loadId = ++lastLoad.current
    // Uma leitura mais antiga que termine depois não pode mostrar o filtro anterior.
    const isCurrent = () => loadId === lastLoad.current
    try {
      const list = await entries.list(profileId, {
        type: filter.type ?? undefined,
        waiting: filter.waiting || undefined,
      })
      if (!isCurrent()) return
      setLoaded({ entries: list, today: dateOf(new Date()), filter })
      setLoadFailed(false)
    } catch {
      if (!isCurrent()) return
      setLoaded(null)
      setLoadFailed(true)
    }
  }, [filter, profileId, entries])

  useFocusEffect(
    useCallback(() => {
      void load()
    }, [load]),
  )

  const days = useMemo(
    () =>
      groupByDay(loaded?.entries ?? []).map((day) => ({
        ...day,
        data: day.entries,
        day: day.date,
      })),
    [loaded],
  )

  return {
    filter,
    applyFilter: (change: Partial<DiaryFilter>) =>
      setFilter((current) => ({ ...current, ...change })),
    clear: () => setFilter(NO_FILTER),
    loaded,
    days,
    loadFailed,
    load,
  }
}
