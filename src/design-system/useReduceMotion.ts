import { createContext, use, useEffect, useState } from 'react'
import { AccessibilityInfo } from 'react-native'

/** `true` quando a pessoa pediu menos movimento só no Pitoku. */
export const ReducedMotionContext = createContext(false)

/**
 * Vale o pedido do sistema ou o do app, o que vier. Começa em `true`: até o sistema responder, nada se
 * move.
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
