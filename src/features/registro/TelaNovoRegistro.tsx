import { useLocalSearchParams, useRouter } from 'expo-router'
import { useState } from 'react'
import { Alert } from 'react-native'

import { Button } from '@/design-system/Button'
import { Card } from '@/design-system/Card'
import { ErrorMessage } from '@/design-system/ErrorMessage'
import { AppText } from '@/design-system/AppText'
import { dateOf, isValidDate } from '@/domain/date'
import { isEntryType, hasContent } from '@/domain/draft'
import type { EntryType } from '@/domain/entry'
import { useTextos } from '@/features/localidade/LocalidadeProvider'
import { TelaEmpilhada } from '@/features/navegacao/TelaEmpilhada'
import { useConfirmarSaida } from '@/features/navegacao/useConfirmarSaida'
import { EscolhaDoTipo } from './EscolhaDoTipo'
import { FormularioDoRegistro } from './FormularioDoRegistro'
import { useRascunho } from './useRascunho'

/** Escolher o tipo, contar o que quiser e guardar. Quem vem de Hoje já chega com o tipo e a data. */
export function TelaNovoRegistro() {
  const router = useRouter()
  const { entry: textos } = useTextos()
  const pedido = useLocalSearchParams<{ tipo?: string; data?: string }>()
  const [hoje] = useState(() => dateOf(new Date()))
  // O endereço também pode vir de um link, com qualquer coisa escrita.
  const tipoPedido = isEntryType(pedido.tipo) ? pedido.tipo : null
  const dataPedida =
    pedido.data && isValidDate(pedido.data) && pedido.data < hoje ? pedido.data : hoje

  const { rascunho, ...acoes } = useRascunho(tipoPedido, dataPedida, hoje)
  const [trocando, setTrocando] = useState(false)
  const liberarSaida = useConfirmarSaida(rascunho !== null && hasContent(rascunho), acoes.descartar)

  const escolher = (tipo: EntryType) => {
    acoes.escolherTipo(tipo)
    setTrocando(false)
  }

  const comecarOutro = () =>
    Alert.alert(textos.descartar.titulo, textos.descartar.mensagem, [
      { text: textos.descartar.ficar, style: 'cancel' },
      { text: textos.descartar.sair, style: 'destructive', onPress: acoes.comecarOutro },
    ])

  async function guardar() {
    const registro = await acoes.guardar()
    if (!registro) return
    liberarSaida()
    // Volta sempre para Hoje, que confirma e oferece Desfazer.
    router.dismissTo({ pathname: '/', params: { guardado: registro.id } })
  }

  return (
    <TelaEmpilhada modal titulo={textos.titulo}>
      {acoes.naoLeu && (
        <>
          <ErrorMessage text={textos.naoLeu} />
          <Button variant="secondary" label={textos.tentarDeNovo} onPress={acoes.lerDeNovo} />
        </>
      )}
      {!acoes.lendo && (rascunho === null || trocando) && (
        <EscolhaDoTipo pergunta={textos.escolhaOTipo} aoEscolher={escolher} />
      )}
      {rascunho !== null && !trocando && (
        <>
          {acoes.recuperado && (
            <Card>
              <AppText>{textos.recuperado}</AppText>
              <Button variant="text" label={textos.comecarOutro} onPress={comecarOutro} />
            </Card>
          )}
          <FormularioDoRegistro
            rascunho={rascunho}
            hoje={hoje}
            problema={acoes.problema}
            guardando={acoes.guardando}
            aoMudar={acoes.mudar}
            aoTrocarTipo={() => setTrocando(true)}
            aoGuardar={() => void guardar()}
          />
        </>
      )}
    </TelaEmpilhada>
  )
}
