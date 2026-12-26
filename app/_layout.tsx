import { Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { LocalidadeProvider } from '@/features/localidade/LocalidadeProvider'

export default function Layout() {
  return (
    <LocalidadeProvider>
      <StatusBar style="auto" />
      <Stack screenOptions={{ headerShown: false }} />
    </LocalidadeProvider>
  )
}
