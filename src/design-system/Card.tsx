import type { ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'

import { ESPACO, RAIO } from './tokens'
import { useCores } from './useColors'

export function Cartao({ children }: { children: ReactNode }) {
  const cores = useCores()

  return (
    <View style={[estilos.cartao, { backgroundColor: cores.cartao, borderColor: cores.linha }]}>
      {children}
    </View>
  )
}

const estilos = StyleSheet.create({
  cartao: { borderWidth: 1, borderRadius: RAIO.cartao, padding: ESPACO.g, gap: ESPACO.m },
})
