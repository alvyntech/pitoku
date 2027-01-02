import { StyleSheet, View } from 'react-native'

import { OptionList } from '@/design-system/OptionList'
import { DatePicker } from '@/design-system/DatePicker'
import { AppText } from '@/design-system/AppText'
import { SPACE } from '@/design-system/tokens'
import type { IsoDate } from '@/domain/date'
import { replyStatus, type EntryEdit, type ReplyStatus } from '@/domain/entry-edit'
import { useTextos } from '@/features/localidade/LocalidadeProvider'

type Props = { edicao: EntryEdit; hoje: IsoDate; aoMudar: (mudancas: Partial<EntryEdit>) => void }

/** A resposta da escola em uma conversa que já está no diário, com o dia em que chegou. */
export function CampoDaResposta({ edicao, hoje, aoMudar }: Props) {
  const {
    entry: textos,
    diary: diario,
    dates: datas,
    today: textosDaData,
    navigation: navegacao,
  } = useTextos()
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
      <OptionList<ReplyStatus>
        label={textos.reply}
        options={[
          { value: 'none', label: textos.edit.noReply },
          { value: 'waiting', label: textos.waiting },
          { value: 'replied', label: textos.edit.replied },
        ]}
        selected={situacao}
        onSelect={escolher}
      />
      {situacao === 'replied' && (
        <>
          <AppText variant="label">{diario.entry.replyDate}</AppText>
          <DatePicker
            date={dia}
            // A resposta não vem antes da conversa.
            from={edicao.date < hoje ? edicao.date : hoje}
            to={hoje}
            onChange={(respondidaEm) => aoMudar({ repliedOn: respondidaEm })}
            label={diario.day(datas.long(dia, hoje))}
            hint={diario.entry.dateHint}
            title={diario.entry.replyDate}
            confirmText={textosDaData.useDate}
            cancelText={textosDaData.cancel}
            closeText={navegacao.close}
          />
        </>
      )}
    </View>
  )
}

const estilos = StyleSheet.create({ grupo: { gap: SPACE.s } })
