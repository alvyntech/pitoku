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
  const { diario, entry: textos, datas } = useTextos()
  const {
    type: tipo,
    date: data,
    note: nota,
    role: papel,
    channel: meio,
    hoursOut: horasFora,
    repliedOn: respondidaEm,
  } = dados
  const porExtenso = (dia: IsoDate) => diario.dia(datas.porExtenso(dia, hoje))

  const fatos: [rotulo: string, valor: string | null][] = [
    [diario.registro.data, porExtenso(data)],
    [textos.horasFora, horasFora === null ? null : formatHours(horasFora)],
    [textos.meio, meio && textos.channels[meio]],
    [textos.apoio, apoio],
    [tipo === 'stay_home' ? textos.quemPediu : textos.quemParticipou, papel && textos.roles[papel]],
    [textos.perguntas[tipo], nota],
    [diario.registro.respondidaEm, respondidaEm && porExtenso(respondidaEm)],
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
