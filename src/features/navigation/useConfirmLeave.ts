import { usePreventRemove } from 'expo-router'
import { useState } from 'react'
import { Alert } from 'react-native'

import { useTexts } from '@/features/region/RegionProvider'

/**
 * Pergunta antes de descartar o que a pessoa escreveu. Use direto quando o formulário está em uma
 * folha, que se fecha sem trocar de tela. Em uma tela, use `useConfirmLeave`.
 */
export function useAskBeforeLeaving() {
  const { navigation } = useTexts()
  const { title, message, stay, leave } = navigation.leaveWithoutSaving

  return (onLeave: () => void) =>
    Alert.alert(
      title,
      message,
      [
        { text: stay, style: 'cancel' },
        { text: leave, style: 'destructive', onPress: onLeave },
      ],
      { cancelable: true },
    )
}

/**
 * Enquanto `hasUnsavedText` for verdadeiro, toda forma de fechar a tela pergunta antes: o botão
 * de voltar, o Voltar do Android e o gesto do iPhone. A tela precisa estar empilhada sobre as abas.
 *
 * `onDiscard` roda quando a pessoa escolhe sair sem guardar.
 *
 * Devolve `allowLeave`: chame depois de guardar e antes de navegar.
 */
export function useConfirmLeave(hasUnsavedText: boolean, onDiscard?: () => void) {
  const ask = useAskBeforeLeaving()
  const [allowed, setAllowed] = useState(false)

  const turnOff = usePreventRemove(hasUnsavedText && !allowed, ({ repeat }) =>
    ask(() => {
      setAllowed(true)
      onDiscard?.()
      repeat()
    }),
  )

  return () => {
    setAllowed(true)
    turnOff()
  }
}
