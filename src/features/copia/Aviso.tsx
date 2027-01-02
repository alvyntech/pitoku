import type { LucideIcon } from 'lucide-react-native'
import { StyleSheet, View } from 'react-native'

import { Icone } from '@/design-system/Icon'
import { Texto } from '@/design-system/AppText'
import { ESPACO } from '@/design-system/tokens'

export function Aviso({ icone, texto }: { icone: LucideIcon; texto: string }) {
  return (
    <View style={estilos.aviso}>
      <Icone desenho={icone} cor="destaque" />
      <Texto estilo={estilos.texto}>{texto}</Texto>
    </View>
  )
}

const estilos = StyleSheet.create({
  aviso: { flexDirection: 'row', gap: ESPACO.m },
  texto: { flex: 1 },
})
