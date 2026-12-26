import { Stack, ThemeProvider } from 'expo-router'
import { StatusBar } from 'expo-status-bar'

import { useTemaDoFundo } from '@/features/abertura/useTemaDoFundo'

export default function Layout() {
  return (
    <ThemeProvider value={useTemaDoFundo()}>
      <StatusBar style="auto" />
      <Stack screenOptions={{ headerShown: false }} />
    </ThemeProvider>
  )
}
