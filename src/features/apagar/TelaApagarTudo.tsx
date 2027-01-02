import { useRouter } from 'expo-router'
import Download from 'lucide-react-native/icons/download'
import Trash from 'lucide-react-native/icons/trash-2'
import { useState } from 'react'
import { Alert } from 'react-native'

import { Button } from '@/design-system/Button'
import { Card } from '@/design-system/Card'
import { ErrorMessage } from '@/design-system/ErrorMessage'
import { AppText } from '@/design-system/AppText'
import { useApagarTudo } from '@/features/banco/PortaDoBanco'
import { useTextos } from '@/features/localidade/LocalidadeProvider'
import { TelaEmpilhada } from '@/features/navegacao/TelaEmpilhada'
import { usePerfil } from '@/features/perfil/PortaDoPerfil'

/** Apaga só depois de dois toques: o botão desta tela e o da pergunta do sistema. */
export function TelaApagarTudo() {
  const { nickname: apelido } = usePerfil()
  const { apagar } = useTextos()
  const router = useRouter()
  const apagarTudo = useApagarTudo()
  const [apagando, setApagando] = useState(false)
  const [naoComecou, setNaoComecou] = useState(false)

  async function comecar() {
    setApagando(true)
    try {
      // Volta ao início antes de as telas saírem, para o próximo diário não abrir aqui.
      await apagarTudo(() => router.dismissTo('/'))
    } catch {
      setNaoComecou(true)
      setApagando(false)
    }
  }

  function confirmar() {
    setNaoComecou(false)
    Alert.alert(
      apagar.confirmar.titulo,
      apagar.confirmar.mensagem(apelido),
      [
        { text: apagar.manter, style: 'cancel' },
        { text: apagar.apagar, style: 'destructive', onPress: () => void comecar() },
      ],
      { cancelable: true },
    )
  }

  return (
    <TelaEmpilhada titulo={apagar.titulo}>
      <AppText>{apagar.oQueSai(apelido)}</AppText>
      <AppText>{apagar.semVolta}</AppText>
      <AppText>{apagar.oQueFica}</AppText>
      <Card>
        <AppText variant="section" header>
          {apagar.copiaAntes}
        </AppText>
        <AppText>{apagar.explicaCopia}</AppText>
        <Button
          variant="secondary"
          icon={Download}
          label={apagar.guardarCopia}
          disabled={apagando}
          onPress={() => router.navigate('/guardar-copia')}
        />
      </Card>
      {naoComecou && <ErrorMessage text={apagar.naoComecou} />}
      <Button
        variant="danger"
        icon={Trash}
        label={apagando ? apagar.apagando : apagar.apagar}
        busy={apagando}
        onPress={confirmar}
      />
    </TelaEmpilhada>
  )
}
