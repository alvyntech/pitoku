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

/** Antes de qualquer resposta possível: a tela lê tudo, e trocar o período não espera o banco. */
const SINCE_EVER: IsoDate = '1970-01-01'

export const OPTIONAL_SECTIONS = SUMMARY_SECTIONS.filter(
  (id): id is OptionalSection => id !== 'worked',
)

export type PeriodChoice = PeriodPreset | 'dates'

const currentDay = () => dateOf(new Date())

/**
 * O resumo que a família está montando. As escolhas e os ajustes ficam só na memória: aqui o diário é
 * lido e nunca escrito.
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
      // Uma prévia velha poderia levar à escola algo que a família já corrigiu no diário.
      setLoaded(null)
      setLoadFailed(true)
    }
  }, [profileId, entries, goals, supports, reviews])

  useFocusEffect(
    useCallback(() => {
      void load()
    }, [load]),
  )

  // O dia pode ter virado com o app em segundo plano.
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
    /** As datas próprias começam pelo período que já estava à vista. */
    selectPeriod(next: PeriodChoice) {
      if (next === 'dates') setDates({ start, end })
      setChoice(next)
    },
    changeDates: (change: Partial<Period>) => setDates((current) => ({ ...current, ...change })),
    sections,
    selectSections: setSections,
    /** Nulo enquanto lê, ou se não deu para ler. */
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
      // Os fatos são os que a família leu ao abrir a edição: o dia pode ter virado com a folha aberta.
      if (fromDiary) setAdjustments((current) => editItem(current, item, fromDiary.text, text))
    },
  }
}
