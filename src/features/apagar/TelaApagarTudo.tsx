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
  const { erase: apagar } = useTextos()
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
      apagar.confirm.title,
      apagar.confirm.message(apelido),
      [
        { text: apagar.keep, style: 'cancel' },
        { text: apagar.erase, style: 'destructive', onPress: () => void comecar() },
      ],
      { cancelable: true },
    )
  }

  return (
    <TelaEmpilhada titulo={apagar.title}>
      <AppText>{apagar.whatGoes(apelido)}</AppText>
      <AppText>{apagar.noWayBack}</AppText>
      <AppText>{apagar.whatStays}</AppText>
      <Card>
        <AppText variant="section" header>
          {apagar.backupFirst}
        </AppText>
        <AppText>{apagar.backupExplanation}</AppText>
        <Button
          variant="secondary"
          icon={Download}
          label={apagar.saveBackup}
          disabled={apagando}
          onPress={() => router.navigate('/guardar-copia')}
        />
      </Card>
      {naoComecou && <ErrorMessage text={apagar.startFailed} />}
      <Button
        variant="danger"
        icon={Trash}
        label={apagando ? apagar.erasing : apagar.erase}
        busy={apagando}
        onPress={confirmar}
      />
    </TelaEmpilhada>
  )
}
