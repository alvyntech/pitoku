import { StyleSheet, View } from 'react-native'

import { Botao } from '@/design-system/Botao'
import { Cartao } from '@/design-system/Cartao'
import { ListaDeOpcoes } from '@/design-system/ListaDeOpcoes'
import { MensagemDeErro } from '@/design-system/MensagemDeErro'
import { Texto } from '@/design-system/Texto'
import { ESPACO, TOQUE_MINIMO } from '@/design-system/tokens'
import { RESPOSTAS, type Resposta } from '@/domain/plano'
import type { ItemDaRevisao } from '@/domain/revisao'
import { useTextos } from '@/features/localidade/LocalidadeProvider'

type Props = ItemDaRevisao & {
  naoGuardou: boolean
  /** Nulo tira a resposta. */
  aoResponder: (resposta: Resposta | null) => void
}

export function CartaoDoApoio({ apoio, resposta, naoGuardou, aoResponder }: Props) {
  const { semana: textos } = useTextos()

  // Sem resposta, um arquivado sairia da semana na hora, sem volta pela tela. Ele só pode ser corrigido.
  const situacao = apoio.arquivado
    ? textos.arquivado
    : resposta === null
      ? textos.naoRespondido
      : null

  return (
    <Cartao>
      <ListaDeOpcoes
        rotulo={apoio.texto}
        opcoes={RESPOSTAS.map((valor) => ({ valor, rotulo: textos.respostas[valor] }))}
        escolhida={resposta}
        aoEscolher={aoResponder}
      />
      {naoGuardou && <MensagemDeErro texto={textos.naoGuardou} />}
      {/* A linha tem a altura do botão: responder não empurra o próximo apoio sob o dedo. */}
      <View style={estilos.rodape}>
        {situacao === null ? (
          <Botao
            tipo="texto"
            rotulo={textos.tirarResposta}
            nomeAcessivel={textos.nomeDeTirarResposta(apoio.texto)}
            aoTocar={() => aoResponder(null)}
          />
        ) : (
          <Texto variante="rotulo" cor="textoSecundario" estilo={estilos.situacao}>
            {situacao}
          </Texto>
        )}
      </View>
    </Cartao>
  )
}

const estilos = StyleSheet.create({
  rodape: { minHeight: TOQUE_MINIMO, flexDirection: 'row', alignItems: 'center' },
  situacao: { flexShrink: 1, paddingVertical: ESPACO.m, paddingHorizontal: ESPACO.g },
})
