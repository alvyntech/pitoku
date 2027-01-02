import ChevronLeft from 'lucide-react-native/icons/chevron-left'
import ChevronRight from 'lucide-react-native/icons/chevron-right'
import { StyleSheet, View } from 'react-native'

import { Botao } from '@/design-system/Button'
import { Texto } from '@/design-system/AppText'
import { ESPACO } from '@/design-system/tokens'
import { useTextos } from '@/features/localidade/LocalidadeProvider'

type Props = {
  /** O período da semana, já por extenso. */
  periodo: string
  ehAtual: boolean
  aoVoltar: () => void
  aoAvancar: () => void
  aoVoltarParaEsta: () => void
}

/** A semana à vista e os botões para ir a outra. Não passa da semana atual. */
export function TrocaDeSemana({ periodo, ehAtual, ...acoes }: Props) {
  const { weeklyReview: textos } = useTextos()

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
