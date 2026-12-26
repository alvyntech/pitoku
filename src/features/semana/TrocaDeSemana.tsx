import ChevronLeft from 'lucide-react-native/icons/chevron-left'
import ChevronRight from 'lucide-react-native/icons/chevron-right'
import { useState } from 'react'
import { StyleSheet, View } from 'react-native'

import { Botao } from '@/design-system/Botao'
import { Texto } from '@/design-system/Texto'
import { ESPACO } from '@/design-system/tokens'
import { useAnuncioNoIOS } from '@/design-system/useAnuncioNoIOS'
import type { Data } from '@/domain/data'
import { useTextos } from '@/features/localidade/LocalidadeProvider'

type Props = {
  hoje: Data
  semana: Data
  ehAtual: boolean
  aoVoltar: () => void
  aoAvancar: () => void
  aoVoltarParaEsta: () => void
}

/** A semana à vista e os botões para ir a outra. Não passa da semana atual. */
export function TrocaDeSemana({ hoje, semana, ehAtual, ...acoes }: Props) {
  const { semana: textos, datas } = useTextos()
  const periodo = datas.semana(semana, hoje)
  // Ao abrir, o leitor de tela já lê o título. O aviso é só para quando a semana muda.
  const [aoAbrir] = useState(periodo)
  const [mudou, setMudou] = useState(false)
  if (!mudou && periodo !== aoAbrir) setMudou(true)
  useAnuncioNoIOS(mudou ? periodo : undefined)

  return (
    <View style={estilos.troca}>
      <View accessibilityLiveRegion="polite">
        <Texto variante="secao" cabecalho>
          {periodo}
        </Texto>
        {ehAtual && <Texto cor="textoSecundario">{textos.estaSemana}</Texto>}
      </View>
      <View style={estilos.botoes}>
        <Botao
          tipo="secundario"
          icone={ChevronLeft}
          rotulo={textos.semanaAnterior}
          aoTocar={acoes.aoVoltar}
        />
        <Botao
          tipo="secundario"
          icone={ChevronRight}
          rotulo={textos.semanaSeguinte}
          desativado={ehAtual}
          aoTocar={acoes.aoAvancar}
        />
      </View>
      {!ehAtual && (
        <Botao tipo="texto" rotulo={textos.voltarParaEsta} aoTocar={acoes.aoVoltarParaEsta} />
      )}
    </View>
  )
}

const estilos = StyleSheet.create({
  troca: { gap: ESPACO.m },
  botoes: { flexDirection: 'row', flexWrap: 'wrap', gap: ESPACO.p },
})
