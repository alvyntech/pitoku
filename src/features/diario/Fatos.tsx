import { StyleSheet, View } from 'react-native'

import { AppText } from '@/design-system/AppText'
import { SPACE } from '@/design-system/tokens'
import type { IsoDate } from '@/domain/date'
import { formatHours } from '@/domain/draft'
import type { EntryData } from '@/domain/entry'
import { useTextos } from '@/features/localidade/LocalidadeProvider'

type Props = { dados: EntryData; apoio: string | null; hoje: IsoDate }

/** O que foi informado em um registro, ou em uma versão anterior dele. */
export function Fatos({ dados, apoio, hoje }: Props) {
  const { diary: diario, entry: textos, dates: datas } = useTextos()
  const {
    type: tipo,
    date: data,
    note: nota,
    role: papel,
    channel: meio,
    hoursOut: horasFora,
    repliedOn: respondidaEm,
  } = dados
  const porExtenso = (dia: IsoDate) => diario.day(datas.long(dia, hoje))

  const fatos: [rotulo: string, valor: string | null][] = [
    [diario.entry.date, porExtenso(data)],
    [textos.hoursOut, horasFora === null ? null : formatHours(horasFora)],
    [textos.channel, meio && textos.channels[meio]],
    [textos.support, apoio],
    [tipo === 'stay_home' ? textos.whoAsked : textos.whoTookPart, papel && textos.roles[papel]],
    [textos.questions[tipo], nota],
    [diario.entry.repliedOn, respondidaEm && porExtenso(respondidaEm)],
  ]

  return fatos.map(
    ([rotulo, valor]) =>
      valor !== null && (
        <View key={rotulo} accessible style={estilos.fato}>
          <AppText variant="caption" color="textSecondary">
            {rotulo}
          </AppText>
          <AppText>{valor}</AppText>
        </View>
      ),
  )
}

const estilos = StyleSheet.create({ fato: { gap: SPACE.xs } })
