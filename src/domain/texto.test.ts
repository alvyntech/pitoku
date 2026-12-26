import { expect, it } from 'vitest'

import { trecho } from './texto'

it('um texto curto fica inteiro', () => {
  expect(trecho('Uma frase', 9)).toBe('Uma frase')
})

it('um texto longo termina em uma palavra inteira', () => {
  expect(trecho('A pausa na biblioteca ajudou', 15)).toBe('A pausa na…')
  expect(trecho('A pausa na biblioteca ajudou', 11)).toBe('A pausa na…')
})

it('uma palavra maior que o limite é cortada, sem partir um emoji', () => {
  expect(trecho('🙂🙂🙂🙂', 2)).toBe('🙂🙂…')
})
