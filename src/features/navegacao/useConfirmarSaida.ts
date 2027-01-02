import { usePreventRemove } from 'expo-router'
import { useState } from 'react'
import { Alert } from 'react-native'

import { useTextos } from '@/features/localidade/LocalidadeProvider'

/**
 * Pergunta antes de descartar o que a pessoa escreveu. Use direto quando o formulário está em uma
 * folha, que se fecha sem trocar de tela. Em uma tela, use `useConfirmarSaida`.
 */
export function usePerguntaAntesDeSair() {
  const { navigation: navegacao } = useTextos()
  const {
    title: titulo,
    message: mensagem,
    stay: ficar,
    leave: sair,
  } = navegacao.leaveWithoutSaving

  return (aoSair: () => void) =>
    Alert.alert(
      titulo,
      mensagem,
      [
        { text: ficar, style: 'cancel' },
        { text: sair, style: 'destructive', onPress: aoSair },
      ],
      { cancelable: true },
    )
}

/**
 * Enquanto `temTextoNaoGuardado` for verdadeiro, toda forma de fechar a tela pergunta antes: o botão
 * de voltar, o Voltar do Android e o gesto do iPhone. A tela precisa estar empilhada sobre as abas.
 *
 * `aoDescartar` roda quando a pessoa escolhe sair sem guardar.
 *
 * Devolve `liberarSaida`: chame depois de guardar e antes de navegar.
 */
export function useConfirmarSaida(temTextoNaoGuardado: boolean, aoDescartar?: () => void) {
  const perguntar = usePerguntaAntesDeSair()
  const [liberada, setLiberada] = useState(false)

  const desligar = usePreventRemove(temTextoNaoGuardado && !liberada, ({ repeat }) =>
    perguntar(() => {
      setLiberada(true)
      aoDescartar?.()
      repeat()
    }),
  )

  return () => {
    setLiberada(true)
    desligar()
  }
}
