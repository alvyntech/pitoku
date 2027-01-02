import ChevronLeft from 'lucide-react-native/icons/chevron-left'
import ChevronRight from 'lucide-react-native/icons/chevron-right'
import { StyleSheet, View } from 'react-native'

import { Button } from '@/design-system/Button'
import { AppText } from '@/design-system/AppText'
import { SPACE } from '@/design-system/tokens'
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
        <AppText variant="section" header>
          {periodo}
        </AppText>
        {ehAtual && <AppText color="textSecondary">{textos.estaSemana}</AppText>}
      </View>
      <View style={estilos.botoes}>
        <Button
          variant="secondary"
          icon={ChevronLeft}
          label={textos.semanaAnterior}
          onPress={acoes.aoVoltar}
        />
        <Button
          variant="secondary"
          icon={ChevronRight}
          label={textos.semanaSeguinte}
          disabled={ehAtual}
          onPress={acoes.aoAvancar}
        />
      </View>
      {!ehAtual && (
        <Button variant="text" label={textos.voltarParaEsta} onPress={acoes.aoVoltarParaEsta} />
      )}
    </View>
  )
}

const estilos = StyleSheet.create({
  troca: { gap: SPACE.m },
  botoes: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACE.s },
})
