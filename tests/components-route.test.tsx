import { createElement } from 'react'
import { afterEach, expect, it, vi } from 'vitest'

import { render, findAll } from './helpers/render'

vi.mock('expo-router', () => ({
  Redirect: ({ href }: { href: string }) => createElement('Redirect', { href }),
}))

afterEach(() => {
  vi.unstubAllGlobals()
  vi.resetModules()
})

async function openRoute(development: boolean) {
  vi.stubGlobal('__DEV__', development)
  const { default: Components } = await import('../app/components')
  // Imported here so that it comes from the same batch of modules as the screen.
  const { AppearanceProvider } = await import('@/features/appearance/AppearanceProvider')
  return render(
    <AppearanceProvider>
      <Components />
    </AppearanceProvider>,
  )
}

it('in the production version, the route of the internal screen goes back to the start', async () => {
  const screen = await openRoute(false)
  expect(findAll(screen, 'Redirect')[0]?.props.href).toBe('/')
  expect(findAll(screen, 'Pressable')).toEqual([])
})

it('in development, the route opens the internal screen', async () => {
  const screen = await openRoute(true)
  expect(findAll(screen, 'Redirect')).toEqual([])
  await vi.waitFor(() => expect(findAll(screen, 'Pressable')).not.toEqual([]))
})
