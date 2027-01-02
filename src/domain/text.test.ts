import { expect, it } from 'vitest'

import { excerpt } from './text'

it('a short text stays whole', () => {
  expect(excerpt('Uma frase', 9)).toBe('Uma frase')
})

it('a long text ends in a whole word', () => {
  expect(excerpt('A pausa na biblioteca ajudou', 15)).toBe('A pausa na…')
  expect(excerpt('A pausa na biblioteca ajudou', 11)).toBe('A pausa na…')
})

it('a word longer than the limit is cut, without breaking an emoji', () => {
  expect(excerpt('🙂🙂🙂🙂', 2)).toBe('🙂🙂…')
})
