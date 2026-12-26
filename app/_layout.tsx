import { Stack, ThemeProvider } from 'expo-router'
import { StatusBar } from 'expo-status-bar'

import { useTemaDoFundo } from '@/features/abertura/useTemaDoFundo'
import { PortaDoBanco } from '@/features/banco/PortaDoBanco'
import { LocalidadeProvider } from '@/features/localidade/LocalidadeProvider'

// Quem chega por um link direto, como pitoku://ajuda, também encontra as abas ao voltar.
export const unstable_settings = { anchor: '(abas)' }

export default function Layout() {
  return (
    <ThemeProvider value={useTemaDoFundo()}>
      <LocalidadeProvider>
        <StatusBar style="auto" />
        <PortaDoBanco>
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="novo-registro" options={{ presentation: 'modal' }} />
          </Stack>
        </PortaDoBanco>
      </LocalidadeProvider>
    </ThemeProvider>
  )
}
