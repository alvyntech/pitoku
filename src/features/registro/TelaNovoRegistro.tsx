import { useLocalSearchParams, useRouter } from 'expo-router'
import { useState } from 'react'
import { Alert } from 'react-native'

import { Botao } from '@/design-system/Botao'
import { Cartao } from '@/design-system/Cartao'
import { MensagemDeErro } from '@/design-system/MensagemDeErro'
import { Texto } from '@/design-system/Texto'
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
          <MensagemDeErro texto={textos.naoLeu} />
          <Botao tipo="secundario" rotulo={textos.tentarDeNovo} aoTocar={acoes.lerDeNovo} />
        </>
      )}
      {!acoes.lendo && (rascunho === null || trocando) && (
        <EscolhaDoTipo pergunta={textos.escolhaOTipo} aoEscolher={escolher} />
      )}
      {rascunho !== null && !trocando && (
        <>
          {acoes.recuperado && (
            <Cartao>
              <Texto>{textos.recuperado}</Texto>
              <Botao tipo="texto" rotulo={textos.comecarOutro} aoTocar={comecarOutro} />
            </Cartao>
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
