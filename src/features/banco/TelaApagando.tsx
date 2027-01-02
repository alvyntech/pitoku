import { StyleSheet, View } from 'react-native'

import { Texto } from '@/design-system/AppText'
import { ESPACO } from '@/design-system/tokens'
import { useAnuncioNoIOS } from '@/design-system/useIosAnnouncement'
import { useCores } from '@/design-system/useColors'
import { useTextos } from '@/features/localidade/LocalidadeProvider'

/** Fica no lugar de todas as telas enquanto o diário sai: nenhuma pode ler ou guardar nada. */
export function TelaApagando() {
  const cores = useCores()
  const { apagar } = useTextos()
  useAnuncioNoIOS(apagar.apagando)

  return (
    <View accessibilityLiveRegion="polite" style={[estilos.tela, { backgroundColor: cores.fundo }]}>
      <Texto variante="secao">{apagar.apagando}</Texto>
    </View>
  )
}

const estilos = StyleSheet.create({
  tela: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: ESPACO.gg },
})
