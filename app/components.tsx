import { Redirect } from 'expo-router'
import { lazy, Suspense } from 'react'

// In the production build, `__DEV__` is false: the route goes back to the start and Metro drops the
// import, so the screen does not even enter the bundle.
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
