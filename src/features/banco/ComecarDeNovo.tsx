import Trash from 'lucide-react-native/icons/trash-2'
import { useState } from 'react'
import { Alert } from 'react-native'

import { Button } from '@/design-system/Button'
import { ErrorMessage } from '@/design-system/ErrorMessage'
import { AppText } from '@/design-system/AppText'
import { useTextos } from '@/features/localidade/LocalidadeProvider'

/** Explica o que se perde. O diário só sai depois de dois toques: este botão e o da pergunta do sistema. */
export function ComecarDeNovo({ aoConfirmar }: { aoConfirmar: () => Promise<void> }) {
  const { apagar, banco } = useTextos()
  const { recomecar } = banco
  const [apagando, setApagando] = useState(false)
  const [naoComecou, setNaoComecou] = useState(false)

  async function comecar() {
    setApagando(true)
    try {
      await aoConfirmar()
    } catch {
      setNaoComecou(true)
    }
    setApagando(false)
  }

  function confirmar() {
    setNaoComecou(false)
    Alert.alert(
      recomecar.confirmar.titulo,
      recomecar.confirmar.mensagem,
      [
        { text: recomecar.confirmar.manter, style: 'cancel' },
        { text: recomecar.apagar, style: 'destructive', onPress: () => void comecar() },
      ],
      { cancelable: true },
    )
  }

  return (
    <>
      <AppText>{recomecar.oQueSai}</AppText>
      <AppText>{recomecar.semVolta}</AppText>
      <AppText>{recomecar.comCopia}</AppText>
      {naoComecou && <ErrorMessage text={apagar.naoComecou} />}
      <Button
        variant="danger"
        icon={Trash}
        label={apagando ? apagar.apagando : recomecar.apagar}
        busy={apagando}
        onPress={confirmar}
      />
    </>
  )
}
