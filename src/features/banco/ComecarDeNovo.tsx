import Trash from 'lucide-react-native/icons/trash-2'
import { useState } from 'react'
import { Alert } from 'react-native'

import { Button } from '@/design-system/Button'
import { ErrorMessage } from '@/design-system/ErrorMessage'
import { AppText } from '@/design-system/AppText'
import { useTextos } from '@/features/localidade/LocalidadeProvider'

/** Explica o que se perde. O diário só sai depois de dois toques: este botão e o da pergunta do sistema. */
export function ComecarDeNovo({ aoConfirmar }: { aoConfirmar: () => Promise<void> }) {
  const { erase: apagar, database: banco } = useTextos()
  const { startOver: recomecar } = banco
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
      recomecar.confirm.title,
      recomecar.confirm.message,
      [
        { text: recomecar.confirm.keep, style: 'cancel' },
        { text: recomecar.erase, style: 'destructive', onPress: () => void comecar() },
      ],
      { cancelable: true },
    )
  }

  return (
    <>
      <AppText>{recomecar.whatGoes}</AppText>
      <AppText>{recomecar.noWayBack}</AppText>
      <AppText>{recomecar.withBackup}</AppText>
      {naoComecou && <ErrorMessage text={apagar.startFailed} />}
      <Button
        variant="danger"
        icon={Trash}
        label={apagando ? apagar.erasing : recomecar.erase}
        busy={apagando}
        onPress={confirmar}
      />
    </>
  )
}
