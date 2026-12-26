import { Stack, ThemeProvider } from 'expo-router'
import { StatusBar } from 'expo-status-bar'

import { useTemaDoFundo } from '@/features/abertura/useTemaDoFundo'
import { PortaDoBanco } from '@/features/banco/PortaDoBanco'

export default function Layout() {
  return (
    <ThemeProvider value={useTemaDoFundo()}>
      <StatusBar style="auto" />
      <PortaDoBanco>
        <Stack screenOptions={{ headerShown: false }} />
      </PortaDoBanco>
    </ThemeProvider>
  )
}
