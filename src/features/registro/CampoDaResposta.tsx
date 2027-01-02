import { StyleSheet, View } from 'react-native'

import { ListaDeOpcoes } from '@/design-system/ListaDeOpcoes'
import { SeletorDeData } from '@/design-system/SeletorDeData'
import { Texto } from '@/design-system/Texto'
import { ESPACO } from '@/design-system/tokens'
import type { Data } from '@/domain/date'
import { situacaoDaResposta, type Edicao, type SituacaoDaResposta } from '@/domain/entry-edit'
import { useTextos } from '@/features/localidade/LocalidadeProvider'

type Props = { edicao: Edicao; hoje: Data; aoMudar: (mudancas: Partial<Edicao>) => void }

/** A resposta da escola em uma conversa que já está no diário, com o dia em que chegou. */
export function CampoDaResposta({ edicao, hoje, aoMudar }: Props) {
  const { registro: textos, diario, datas, hoje: textosDaData, navegacao } = useTextos()
  const situacao = situacaoDaResposta(edicao)
  const dia = edicao.respondidaEm ?? hoje

  const escolher = (nova: SituacaoDaResposta) =>
    aoMudar(
      {
        nenhuma: { aguardandoResposta: false, respondidaEm: null },
        // O dia continua aqui, para o caso de o toque ter sido sem querer.
        aguardando: { aguardandoResposta: true },
        respondida: { aguardandoResposta: false, respondidaEm: dia },
      }[nova],
    )

  return (
    <View style={estilos.grupo}>
      <ListaDeOpcoes<SituacaoDaResposta>
        rotulo={textos.resposta}
        opcoes={[
          { valor: 'nenhuma', rotulo: textos.editar.semResposta },
          { valor: 'aguardando', rotulo: textos.aguardando },
          { valor: 'respondida', rotulo: textos.editar.respondida },
        ]}
        escolhida={situacao}
        aoEscolher={escolher}
      />
      {situacao === 'respondida' && (
        <>
          <Texto variante="rotulo">{diario.registro.dataDaResposta}</Texto>
          <SeletorDeData
            data={dia}
            // A resposta não vem antes da conversa.
            desde={edicao.data < hoje ? edicao.data : hoje}
            ate={hoje}
            aoMudar={(respondidaEm) => aoMudar({ respondidaEm })}
            rotulo={diario.dia(datas.porExtenso(dia, hoje))}
            dica={diario.registro.dicaDaData}
            titulo={diario.registro.dataDaResposta}
            textoUsar={textosDaData.usarData}
            textoCancelar={textosDaData.cancelar}
            textoFechar={navegacao.fechar}
          />
        </>
      )}
    </View>
  )
}

const estilos = StyleSheet.create({ grupo: { gap: ESPACO.p } })
