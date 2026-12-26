import { useEffect, useState } from 'react'
import { AccessibilityInfo } from 'react-native'

/** Começa em `true`: até o sistema responder, nada se move. */
export function useReduzirMovimento() {
  const [reduzir, setReduzir] = useState(true)

  useEffect(() => {
    let ativo = true
    void AccessibilityInfo.isReduceMotionEnabled().then((valor) => {
      if (ativo) setReduzir(valor)
    })
    const inscricao = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduzir)
    return () => {
      ativo = false
      inscricao.remove()
    }
  }, [])

  return reduzir
}
