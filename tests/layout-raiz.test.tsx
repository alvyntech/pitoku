import { createElement, Fragment } from 'react'
import { expect, it, vi } from 'vitest'

import Layout from '../app/_layout'
import { sistema } from './apoio/react-native'
import { renderizar, todos } from './apoio/renderizar'

vi.mock('expo-crypto', () => ({ randomUUID: () => 'id-1' }))
// Já com perfil: sem ele, o app abre nas boas-vindas.
const banco = {
  getFirstAsync: async () => ({ id: 'p1', nickname: 'Léo', grade: 8, region: 'br' }),
}
vi.mock('@/data/database/database', () => ({
  openDatabase: async () => ({ type: 'open', database: banco }),
}))
const apagarPdfs = vi.hoisted(() => vi.fn())
vi.mock('@/features/meeting/pdf', () => ({ erasePdfs: apagarPdfs }))
vi.mock('expo-status-bar', () => ({ StatusBar: () => null }))
vi.mock('expo-system-ui', () => ({ setBackgroundColorAsync: async () => undefined }))
vi.mock('expo-router', () => ({
  DefaultTheme: { colors: {} },
  Stack: Object.assign((props: object) => createElement('Stack', props), {
    Screen: (props: object) => createElement('Screen', props),
  }),
  ThemeProvider: Fragment,
}))

it.each([
  [true, 'none'],
  [false, undefined],
])('com “reduzir movimento” em %s, a animação entre telas é %s', async (reduzir, animation) => {
  sistema.reduzirMovimento = reduzir
  const app = await renderizar(<Layout />)
  expect(todos(app, 'Stack')[0]?.props.screenOptions).toMatchObject({ animation })
})

it('ao abrir, tira o PDF que sobrou se o app fechou logo depois de compartilhar', async () => {
  apagarPdfs.mockClear()
  await renderizar(<Layout />)
  expect(apagarPdfs).toHaveBeenCalledOnce()
})
