import { Redirect } from 'expo-router'
import { lazy, Suspense } from 'react'

// Na versão de produção, `__DEV__` é false: a rota volta ao início e o Metro descarta o import, então a
// tela nem entra no bundle.
const ComponentsScreen = __DEV__
  ? lazy(async () => ({
      default: (await import('@/features/components/ComponentsScreen')).ComponentsScreen,
    }))
  : null

export default function Components() {
  if (!ComponentsScreen) return <Redirect href="/" />

  return (
    <Suspense fallback={null}>
      <ComponentsScreen />
    </Suspense>
  )
}
