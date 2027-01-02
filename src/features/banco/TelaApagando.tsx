import { StyleSheet, View } from 'react-native'

import { AppText } from '@/design-system/AppText'
import { SPACE } from '@/design-system/tokens'
import { useIosAnnouncement } from '@/design-system/useIosAnnouncement'
import { useColors } from '@/design-system/useColors'
import { useTextos } from '@/features/localidade/LocalidadeProvider'

/** Fica no lugar de todas as telas enquanto o diário sai: nenhuma pode ler ou guardar nada. */
export function TelaApagando() {
  const cores = useColors()
  const { erase: apagar } = useTextos()
  useIosAnnouncement(apagar.erasing)

  return (
    <View
      accessibilityLiveRegion="polite"
      style={[estilos.tela, { backgroundColor: cores.background }]}
    >
      <AppText variant="section">{apagar.erasing}</AppText>
    </View>
  )
}

const estilos = StyleSheet.create({
  tela: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: SPACE.xl },
})
