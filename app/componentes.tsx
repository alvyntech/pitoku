import { Redirect } from 'expo-router'
import { lazy, Suspense } from 'react'

// Na versão de produção, `__DEV__` é false: a rota volta ao início e o Metro descarta o import, então a
// tela nem entra no bundle.
const TelaDeComponentes = __DEV__
  ? lazy(async () => ({
      default: (await import('@/features/componentes/TelaDeComponentes')).TelaDeComponentes,
    }))
  : null

export default function Componentes() {
  if (!TelaDeComponentes) return <Redirect href="/" />

  return (
    <Suspense fallback={null}>
      <TelaDeComponentes />
    </Suspense>
  )
}
