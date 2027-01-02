import { StyleSheet, View } from 'react-native'

import { ListaDeOpcoes } from '@/design-system/ListaDeOpcoes'
import { SeletorDeData } from '@/design-system/SeletorDeData'
import { Texto } from '@/design-system/Texto'
import { ESPACO } from '@/design-system/tokens'
import type { IsoDate } from '@/domain/date'
import { replyStatus, type EntryEdit, type ReplyStatus } from '@/domain/entry-edit'
import { useTextos } from '@/features/localidade/LocalidadeProvider'

type Props = { edicao: EntryEdit; hoje: IsoDate; aoMudar: (mudancas: Partial<EntryEdit>) => void }

/** A resposta da escola em uma conversa que já está no diário, com o dia em que chegou. */
export function CampoDaResposta({ edicao, hoje, aoMudar }: Props) {
  const { entry: textos, diario, datas, hoje: textosDaData, navegacao } = useTextos()
  const situacao = replyStatus(edicao)
  const dia = edicao.repliedOn ?? hoje

  const escolher = (nova: ReplyStatus) =>
    aoMudar(
      {
        none: { waiting: false, repliedOn: null },
        // O dia continua aqui, para o caso de o toque ter sido sem querer.
        waiting: { waiting: true },
        replied: { waiting: false, repliedOn: dia },
      }[nova],
    )

  return (
    <View style={estilos.grupo}>
      <ListaDeOpcoes<ReplyStatus>
        rotulo={textos.resposta}
        opcoes={[
          { valor: 'none', rotulo: textos.editar.semResposta },
          { valor: 'waiting', rotulo: textos.waiting },
          { valor: 'replied', rotulo: textos.editar.respondida },
        ]}
        escolhida={situacao}
        aoEscolher={escolher}
      />
      {situacao === 'replied' && (
        <>
          <Texto variante="rotulo">{diario.registro.dataDaResposta}</Texto>
          <SeletorDeData
            data={dia}
            // A resposta não vem antes da conversa.
            desde={edicao.date < hoje ? edicao.date : hoje}
            ate={hoje}
            aoMudar={(respondidaEm) => aoMudar({ repliedOn: respondidaEm })}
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
