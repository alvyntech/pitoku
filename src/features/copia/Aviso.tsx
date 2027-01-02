import type { LucideIcon } from 'lucide-react-native'
import { StyleSheet, View } from 'react-native'

import { Icon } from '@/design-system/Icon'
import { AppText } from '@/design-system/AppText'
import { SPACE } from '@/design-system/tokens'

export function Aviso({ icone, texto }: { icone: LucideIcon; texto: string }) {
  return (
    <View style={estilos.aviso}>
      <Icon glyph={icone} color="accent" />
      <AppText style={estilos.texto}>{texto}</AppText>
    </View>
  )
}

const estilos = StyleSheet.create({
  aviso: { flexDirection: 'row', gap: SPACE.m },
  texto: { flex: 1 },
})
