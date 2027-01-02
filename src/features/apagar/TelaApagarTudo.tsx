import { useRouter } from 'expo-router'
import Download from 'lucide-react-native/icons/download'
import Trash from 'lucide-react-native/icons/trash-2'
import { useState } from 'react'
import { Alert } from 'react-native'

import { Botao } from '@/design-system/Botao'
import { Cartao } from '@/design-system/Cartao'
import { MensagemDeErro } from '@/design-system/MensagemDeErro'
import { Texto } from '@/design-system/Texto'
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
      <Texto>{apagar.oQueSai(apelido)}</Texto>
      <Texto>{apagar.semVolta}</Texto>
      <Texto>{apagar.oQueFica}</Texto>
      <Cartao>
        <Texto variante="secao" cabecalho>
          {apagar.copiaAntes}
        </Texto>
        <Texto>{apagar.explicaCopia}</Texto>
        <Botao
          tipo="secundario"
          icone={Download}
          rotulo={apagar.guardarCopia}
          desativado={apagando}
          aoTocar={() => router.navigate('/guardar-copia')}
        />
      </Cartao>
      {naoComecou && <MensagemDeErro texto={apagar.naoComecou} />}
      <Botao
        tipo="perigo"
        icone={Trash}
        rotulo={apagando ? apagar.apagando : apagar.apagar}
        ocupado={apagando}
        aoTocar={confirmar}
      />
    </TelaEmpilhada>
  )
}
