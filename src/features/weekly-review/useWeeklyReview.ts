import { useFocusEffect } from 'expo-router'
import { useCallback, useEffect, useRef, useState } from 'react'
import { AppState } from 'react-native'

import { dateOf, startOfWeek, addDays, type IsoDate } from '@/domain/date'
import type { Support, Answer, WeeklyReview } from '@/domain/plan'
import { withAnswer, weekHistory, weekReview } from '@/domain/review'
import { useRepositories } from '@/features/database/useRepositories'
import { useProfile } from '@/features/profile/ProfileGate'

/** Before any possible answer: the screen reads the whole history. */
const SINCE_EVER: IsoDate = '1970-01-01'

const currentDay = () => dateOf(new Date())
const failureKey = (week: IsoDate, supportId: string) => `${week} ${supportId}`

/** The week in view, its answers and the previous weeks. */
export function useWeeklyReview() {
  const { id: profileId } = useProfile()
  const { supports: supportRepository, reviews: reviewRepository } = useRepositories()
  const [today, setToday] = useState(currentDay)
  /** Null follows the current week, even when it changes with the screen open. */
  const [selected, setSelected] = useState<IsoDate | null>(null)
  const [data, setData] = useState<{ supports: Support[]; reviews: WeeklyReview[] } | null>(null)
  const [loadFailed, setLoadFailed] = useState(false)
  /** The answers that could not be saved, by week and support. */
  const [failures, setFailures] = useState<readonly string[]>([])
  const lastLoad = useRef(0)

  const currentWeek = startOfWeek(today)
  const week = selected ?? currentWeek

  const load = useCallback(async () => {
    const loadId = ++lastLoad.current
    // A read that started before saving must not bring back the old answer.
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

  /** The presses enter the database queue and none is lost. Null leaves the support without an answer. */
  async function saveAnswer(supportId: string, answer: Answer | null) {
    const key = failureKey(week, supportId)
    const clearFailure = () => setFailures((current) => current.filter((other) => other !== key))
    clearFailure()
    try {
      if (answer === null) await reviewRepository.clear(supportId, week)
      else await reviewRepository.answer(supportId, week, answer)
      // With quick presses, the previous one may have failed after this one started.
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
    /** Null while reading. */
    items: data && weekReview(data.supports, data.reviews, week),
    history: data && weekHistory(data.supports, data.reviews, today),
    saveAnswer,
    /** Whether the last answer for this support, in the week in view, was not saved. */
    saveFailed: (supportId: string) => failures.includes(failureKey(week, supportId)),
    loadFailed,
    load,
  }
}
