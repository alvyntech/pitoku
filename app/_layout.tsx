import { Stack, ThemeProvider } from 'expo-router'
import { StatusBar } from 'expo-status-bar'

import { useTemaDoFundo } from '@/features/abertura/useTemaDoFundo'
import { PortaDoBanco } from '@/features/banco/PortaDoBanco'
import { LocalidadeProvider } from '@/features/localidade/LocalidadeProvider'

export default function Layout() {
  return (
    <ThemeProvider value={useTemaDoFundo()}>
      <LocalidadeProvider>
        <StatusBar style="auto" />
        <PortaDoBanco>
          <Stack screenOptions={{ headerShown: false }} />
        </PortaDoBanco>
      </LocalidadeProvider>
    </ThemeProvider>
  )
}
