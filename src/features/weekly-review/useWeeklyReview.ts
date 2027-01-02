import { useFocusEffect } from 'expo-router'
import { useCallback, useEffect, useRef, useState } from 'react'
import { AppState } from 'react-native'

import { dateOf, startOfWeek, addDays, type IsoDate } from '@/domain/date'
import type { Support, Answer, WeeklyReview } from '@/domain/plan'
import { withAnswer, weekHistory, weekReview } from '@/domain/review'
import { useRepositories } from '@/features/database/useRepositories'
import { useProfile } from '@/features/profile/ProfileGate'

/** Antes de qualquer resposta possível: a tela lê o histórico inteiro. */
const SINCE_EVER: IsoDate = '1970-01-01'

const currentDay = () => dateOf(new Date())
const failureKey = (week: IsoDate, supportId: string) => `${week} ${supportId}`

/** A semana à vista, as respostas dela e as semanas anteriores. */
export function useWeeklyReview() {
  const { id: profileId } = useProfile()
  const { supports: supportRepository, reviews: reviewRepository } = useRepositories()
  const [today, setToday] = useState(currentDay)
  /** Nula acompanha a semana atual, mesmo quando ela vira com a tela aberta. */
  const [selected, setSelected] = useState<IsoDate | null>(null)
  const [data, setData] = useState<{ supports: Support[]; reviews: WeeklyReview[] } | null>(null)
  const [loadFailed, setLoadFailed] = useState(false)
  /** As respostas que não deu para guardar, por semana e apoio. */
  const [failures, setFailures] = useState<readonly string[]>([])
  const lastLoad = useRef(0)

  const currentWeek = startOfWeek(today)
  const week = selected ?? currentWeek

  const load = useCallback(async () => {
    const loadId = ++lastLoad.current
    // Uma leitura que começou antes de guardar não pode trazer de volta a resposta antiga.
    const isCurrent = () => loadId === lastLoad.current
    try {
      const [supports, reviews] = await Promise.all([
        supportRepository.list(profileId),
        reviewRepository.list(profileId, SINCE_EVER, currentDay()),
      ])
      if (!isCurrent()) return
      setData({ supports, reviews })
      setLoadFailed(false)
    } catch {
      if (isCurrent()) setLoadFailed(true)
    }
  }, [profileId, supportRepository, reviewRepository])

  const refresh = useCallback(() => {
    setToday(currentDay())
    void load()
  }, [load])

  useFocusEffect(
    useCallback(() => {
      let midnight: ReturnType<typeof setTimeout>
      const waitForMidnight = () => {
        const now = new Date()
        const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
        midnight = setTimeout(() => {
          setToday(currentDay())
          waitForMidnight()
        }, tomorrow.getTime() - now.getTime())
      }
      refresh()
      waitForMidnight()
      return () => clearTimeout(midnight)
    }, [refresh]),
  )

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh()
    })
    return () => subscription.remove()
  }, [refresh])

  /** Os toques entram na fila do banco e nenhum se perde. Nulo deixa o apoio sem resposta. */
  async function saveAnswer(supportId: string, answer: Answer | null) {
    const key = failureKey(week, supportId)
    const clearFailure = () => setFailures((current) => current.filter((other) => other !== key))
    clearFailure()
    try {
      if (answer === null) await reviewRepository.clear(supportId, week)
      else await reviewRepository.answer(supportId, week, answer)
      // Em toques seguidos, o anterior pode ter falhado depois que este começou.
      clearFailure()
      lastLoad.current++
      setData(
        (current) =>
          current && { ...current, reviews: withAnswer(current.reviews, supportId, week, answer) },
      )
    } catch {
      setFailures((current) => [...current, key])
    }
  }

  const goTo = (other: IsoDate) => setSelected(other < currentWeek ? other : null)

  return {
    today,
    week,
    isCurrent: week === currentWeek,
    goTo,
    goToPrevious: () => goTo(addDays(week, -7)),
    goToNext: () => goTo(addDays(week, 7)),
    backToThisWeek: () => goTo(currentWeek),
    /** Nulos enquanto lê. */
    items: data && weekReview(data.supports, data.reviews, week),
    history: data && weekHistory(data.supports, data.reviews, today),
    saveAnswer,
    /** Se a última resposta deste apoio, na semana à vista, não foi guardada. */
    saveFailed: (supportId: string) => failures.includes(failureKey(week, supportId)),
    loadFailed,
    load,
  }
}
