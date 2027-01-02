import Trash from 'lucide-react-native/icons/trash-2'
import { useState } from 'react'
import { Alert } from 'react-native'

import { Botao } from '@/design-system/Button'
import { MensagemDeErro } from '@/design-system/ErrorMessage'
import { Texto } from '@/design-system/AppText'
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
      <Texto>{recomecar.oQueSai}</Texto>
      <Texto>{recomecar.semVolta}</Texto>
      <Texto>{recomecar.comCopia}</Texto>
      {naoComecou && <MensagemDeErro texto={apagar.naoComecou} />}
      <Botao
        tipo="perigo"
        icone={Trash}
        rotulo={apagando ? apagar.apagando : recomecar.apagar}
        ocupado={apagando}
        aoTocar={confirmar}
      />
    </>
  )
}
