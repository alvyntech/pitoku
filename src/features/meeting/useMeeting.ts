import { useFocusEffect } from 'expo-router'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AppState } from 'react-native'

import {
  adjustSummary,
  editItem,
  hideItem,
  showItem,
  NO_ADJUSTMENTS,
  clearEdit,
  type AdjustedItem,
} from '@/domain/summary-adjustments'
import { dateOf, type IsoDate } from '@/domain/date'
import { paginateSummary } from '@/domain/summary-page'
import { presetPeriod, type Period, type PeriodPreset } from '@/domain/period'
import {
  buildSummary,
  SUMMARY_SECTIONS,
  type SummaryData,
  type OptionalSection,
} from '@/domain/summary'
import { useRepositories } from '@/features/database/useRepositories'
import { useRegion } from '@/features/region/RegionProvider'
import { useProfile } from '@/features/profile/ProfileGate'

/**
 * Before any possible answer: the screen reads everything, and changing the period does not wait
 * for the database.
 */
const SINCE_EVER: IsoDate = '1970-01-01'

export const OPTIONAL_SECTIONS = SUMMARY_SECTIONS.filter(
  (id): id is OptionalSection => id !== 'worked',
)

export type PeriodChoice = PeriodPreset | 'dates'

const currentDay = () => dateOf(new Date())

/**
 * The summary that the family is putting together. The choices and the adjustments stay only in
 * memory: here the diary is read and never written.
 */
export function useMeeting() {
  const { id: profileId, nickname, grade } = useProfile()
  const { region, texts } = useRegion()
  const { entries, goals, supports, reviews } = useRepositories()
  const [today, setToday] = useState(currentDay)
  const [loaded, setLoaded] = useState<Omit<SummaryData, 'nickname' | 'grade'> | null>(null)
  const [loadFailed, setLoadFailed] = useState(false)
  const [choice, setChoice] = useState<PeriodChoice>('four_weeks')
  const [dates, setDates] = useState<Period>(() => presetPeriod('four_weeks', today))
  const [sections, setSections] = useState<readonly OptionalSection[]>(OPTIONAL_SECTIONS)
  const [adjustments, setAdjustments] = useState(NO_ADJUSTMENTS)
  const lastLoad = useRef(0)

  const load = useCallback(async () => {
    const loadId = ++lastLoad.current
    const now = currentDay()
    setToday(now)
    try {
      const [entryList, goalList, supportList, reviewList] = await Promise.all([
        entries.list(profileId),
        goals.list(profileId),
        supports.list(profileId),
        reviews.list(profileId, SINCE_EVER, now),
      ])
      if (loadId !== lastLoad.current) return
      setLoaded({
        entries: entryList,
        goals: goalList,
        supports: supportList,
        reviews: reviewList,
      })
      setLoadFailed(false)
    } catch {
      if (loadId !== lastLoad.current) return
      // An old preview could take to the school something that the family already corrected in the
      // diary.
      setLoaded(null)
      setLoadFailed(true)
    }
  }, [profileId, entries, goals, supports, reviews])

  useFocusEffect(
    useCallback(() => {
      void load()
    }, [load]),
  )

  // The day may have changed with the app in the background.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void load()
    })
    return () => subscription.remove()
  }, [load])

  const { start, end } = choice === 'dates' ? dates : presetPeriod(choice, today)

  const original = useMemo(
    () =>
      loaded &&
      buildSummary(
        { ...loaded, nickname, grade: region.grades[grade] ?? '' },
        { start, end, sections },
        texts,
      ),
    [loaded, nickname, grade, region, start, end, sections, texts],
  )

  const built = useMemo(() => {
    if (!original) return null
    const adjusted = adjustSummary(original, adjustments, texts.summary.noExamples)
    return { ...adjusted, page: paginateSummary(adjusted.summary, texts.summary) }
  }, [original, adjustments, texts])

  return {
    today,
    choice,
    period: { start, end },
    /** The custom dates start from the period that was already showing. */
    selectPeriod(next: PeriodChoice) {
      if (next === 'dates') setDates({ start, end })
      setChoice(next)
    },
    changeDates: (change: Partial<Period>) => setDates((current) => ({ ...current, ...change })),
    sections,
    selectSections: setSections,
    /** Null while reading, or if it could not be read. */
    built,
    loadFailed,
    load,
    hide: (id: string) => setAdjustments((current) => hideItem(current, id)),
    show: (id: string) => setAdjustments((current) => showItem(current, id)),
    revert: (id: string) => setAdjustments((current) => clearEdit(current, id)),
    edit(item: AdjustedItem, text: string) {
      const fromDiary = original?.sections
        .flatMap(({ items }) => items)
        .find(({ id }) => id === item.id)
      // The facts are the ones the family read when opening the edit: the day may have changed with
      // the sheet open.
      if (fromDiary) setAdjustments((current) => editItem(current, item, fromDiary.text, text))
    },
  }
}
