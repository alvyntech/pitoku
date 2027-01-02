import { createElement, Fragment } from 'react'
import { expect, it, vi } from 'vitest'

import Layout from '../app/_layout'
import { fakeSystem } from './helpers/react-native'
import { render, findAll } from './helpers/render'

vi.mock('expo-crypto', () => ({ randomUUID: () => 'id-1' }))
// Already with a profile: without one, the app opens on onboarding.
const database = {
  getFirstAsync: async () => ({ id: 'p1', nickname: 'Léo', grade: 8, region: 'br' }),
}
vi.mock('@/data/database/database', () => ({
  openDatabase: async () => ({ type: 'open', database }),
}))
const erasePdfs = vi.hoisted(() => vi.fn())
vi.mock('@/features/meeting/pdf', () => ({ erasePdfs }))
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
])('with “reduce motion” at %s, the animation between screens is %s', async (reduce, animation) => {
  fakeSystem.reduceMotion = reduce
  const app = await render(<Layout />)
  expect(findAll(app, 'Stack')[0]?.props.screenOptions).toMatchObject({ animation })
})

it('on opening, clears the PDF left behind if the app closed right after sharing', async () => {
  erasePdfs.mockClear()
  await render(<Layout />)
  expect(erasePdfs).toHaveBeenCalledOnce()
})
