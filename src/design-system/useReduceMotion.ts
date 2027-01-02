import { createContext, use, useEffect, useState } from 'react'
import { AccessibilityInfo } from 'react-native'

/** `true` when the person asked for less motion only in Pitoku. */
export const ReducedMotionContext = createContext(false)

/**
 * Follows the request of the system or of the app, either one. Starts as `true`: until the system answers,
 * nothing moves.
 */
export function useReduceMotion() {
  const reducedMotion = use(ReducedMotionContext)
  const [reduce, setReduce] = useState(true)

  useEffect(() => {
    let active = true
    void AccessibilityInfo.isReduceMotionEnabled().then((value) => {
      if (active) setReduce(value)
    })
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce)
    return () => {
      active = false
      subscription.remove()
    }
  }, [])

  return reducedMotion || reduce
}
