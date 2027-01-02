import { createContext, use, useEffect, useState } from 'react'
import { AccessibilityInfo } from 'react-native'

/** `true` quando a pessoa pediu menos movimento só no Pitoku. */
export const SemMovimento = createContext(false)

/**
 * Vale o pedido do sistema ou o do app, o que vier. Começa em `true`: até o sistema responder, nada se
 * move.
 */
export function useReduzirMovimento() {
  const semMovimento = use(SemMovimento)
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

  return semMovimento || reduzir
}
