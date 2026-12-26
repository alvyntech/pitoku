import { useState } from 'react'
import { StyleSheet, View } from 'react-native'

import { Botao } from '@/design-system/Botao'
import { Cartao } from '@/design-system/Cartao'
import { Texto } from '@/design-system/Texto'
import { ESPACO } from '@/design-system/tokens'
import type { Data } from '@/domain/data'
import type { SemanaDoHistorico } from '@/domain/revisao'
import { useTextos } from '@/features/localidade/LocalidadeProvider'

/** Uns dois meses por vez. */
const SEMANAS_POR_VEZ = 8

type Props = {
  semanas: SemanaDoHistorico[]
  hoje: Data
  aoRever: (semana: Data) => void
}

/** Só as palavras que a família marcou, semana a semana. */
export function Historico({ semanas, hoje, aoRever }: Props) {
  const { semana: textos, datas } = useTextos()
  const [quantas, setQuantas] = useState(SEMANAS_POR_VEZ)

  return (
    <View style={estilos.secao}>
      <Texto variante="secao" cabecalho>
        {textos.historico.titulo}
      </Texto>
      {semanas.slice(0, quantas).map(({ semana, itens }) => {
        const periodo = datas.semana(semana, hoje)
        return (
          <Cartao key={semana}>
            <Texto variante="rotulo" cabecalho>
              {periodo}
            </Texto>
            {itens.length === 0 && <Texto>{textos.naoRespondida}</Texto>}
            {itens.map(({ apoio, resposta }) => (
              <Texto key={apoio.id}>
                {textos.historico.item(
                  apoio.texto,
                  resposta === null ? textos.naoRespondido : textos.respostas[resposta],
                )}
              </Texto>
            ))}
            <Botao
              tipo="texto"
              rotulo={textos.historico.rever}
              nomeAcessivel={textos.historico.nomeDeRever(periodo)}
              aoTocar={() => aoRever(semana)}
            />
          </Cartao>
        )
      })}
      {semanas.length > quantas && (
        <Botao
          tipo="secundario"
          rotulo={textos.historico.verMais}
          aoTocar={() => setQuantas(quantas + SEMANAS_POR_VEZ)}
        />
      )}
    </View>
  )
}

const estilos = StyleSheet.create({ secao: { gap: ESPACO.g } })
