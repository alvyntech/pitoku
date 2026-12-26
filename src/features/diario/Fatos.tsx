import { StyleSheet, View } from 'react-native'

import { Texto } from '@/design-system/Texto'
import { ESPACO } from '@/design-system/tokens'
import type { Data } from '@/domain/data'
import { escreverHoras } from '@/domain/rascunho'
import type { DadosDoRegistro } from '@/domain/registro'
import { useTextos } from '@/features/localidade/LocalidadeProvider'

type Props = { dados: DadosDoRegistro; apoio: string | null; hoje: Data }

/** O que foi informado em um registro, ou em uma versão anterior dele. */
export function Fatos({ dados, apoio, hoje }: Props) {
  const { diario, registro: textos, datas } = useTextos()
  const { tipo, data, nota, papel, meio, horasFora, respondidaEm } = dados
  const porExtenso = (dia: Data) => diario.dia(datas.porExtenso(dia, hoje))

  const fatos: [rotulo: string, valor: string | null][] = [
    [diario.registro.data, porExtenso(data)],
    [textos.horasFora, horasFora === null ? null : escreverHoras(horasFora)],
    [textos.meio, meio && textos.meios[meio]],
    [textos.apoio, apoio],
    [
      tipo === 'ficar_em_casa' ? textos.quemPediu : textos.quemParticipou,
      papel && textos.papeis[papel],
    ],
    [textos.perguntas[tipo], nota],
    [diario.registro.respondidaEm, respondidaEm && porExtenso(respondidaEm)],
  ]

  return fatos.map(
    ([rotulo, valor]) =>
      valor !== null && (
        <View key={rotulo} accessible style={estilos.fato}>
          <Texto variante="apoio" cor="textoSecundario">
            {rotulo}
          </Texto>
          <Texto>{valor}</Texto>
        </View>
      ),
  )
}

const estilos = StyleSheet.create({ fato: { gap: ESPACO.pp } })
