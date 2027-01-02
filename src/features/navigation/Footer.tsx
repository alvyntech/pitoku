import type { ReactNode } from 'react'
import { ScrollView, StyleSheet } from 'react-native'

/**
 * O que fica depois da área que rola, como o aviso com Desfazer. Com a letra no maior tamanho, um aviso
 * passa da altura da tela: aqui ele ocupa no máximo metade dela e rola por dentro, para o conteúdo não
 * sumir nem o Desfazer ficar atrás das abas.
 */
export function Footer({ children }: { children: ReactNode }) {
  return (
    <ScrollView
      // No Android, a barra de rolagem sempre à vista mostra que há mais para baixo.
      persistentScrollbar
      keyboardShouldPersistTaps="handled"
      style={styles.footer}
    >
      {children}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  footer: { flexGrow: 0, flexShrink: 0, maxHeight: '50%' },
})
