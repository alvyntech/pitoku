import { Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'

import { PortaDoBanco } from '@/features/banco/PortaDoBanco'

export default function Layout() {
  return (
    <>
      <StatusBar style="auto" />
      <PortaDoBanco>
        <Stack screenOptions={{ headerShown: false }} />
      </PortaDoBanco>
    </>
  )
}
