import { Stack, ThemeProvider } from 'expo-router'
import { StatusBar } from 'expo-status-bar'

import { useTemaDoFundo } from '@/features/abertura/useTemaDoFundo'
import { LocalidadeProvider } from '@/features/localidade/LocalidadeProvider'

export default function Layout() {
  return (
    <ThemeProvider value={useTemaDoFundo()}>
      <LocalidadeProvider>
        <StatusBar style="auto" />
        <Stack screenOptions={{ headerShown: false }} />
      </LocalidadeProvider>
    </ThemeProvider>
  )
}
