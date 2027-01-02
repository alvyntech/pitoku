import { createElement } from 'react'
import { afterEach, expect, it, vi } from 'vitest'

import { renderizar, todos } from './apoio/renderizar'

vi.mock('expo-router', () => ({
  Redirect: ({ href }: { href: string }) => createElement('Redirect', { href }),
}))

afterEach(() => {
  vi.unstubAllGlobals()
  vi.resetModules()
})

async function abrirRota(desenvolvimento: boolean) {
  vi.stubGlobal('__DEV__', desenvolvimento)
  const { default: Componentes } = await import('../app/componentes')
  // Importado aqui, para vir da mesma leva de módulos que a tela.
  const { AppearanceProvider: AparenciaProvider } =
    await import('@/features/appearance/AppearanceProvider')
  return renderizar(
    <AparenciaProvider>
      <Componentes />
    </AparenciaProvider>,
  )
}

it('na versão de produção, a rota da tela interna volta ao início', async () => {
  const tela = await abrirRota(false)
  expect(todos(tela, 'Redirect')[0]?.props.href).toBe('/')
  expect(todos(tela, 'Pressable')).toEqual([])
})

it('em desenvolvimento, a rota abre a tela interna', async () => {
  const tela = await abrirRota(true)
  expect(todos(tela, 'Redirect')).toEqual([])
  await vi.waitFor(() => expect(todos(tela, 'Pressable')).not.toEqual([]))
})
