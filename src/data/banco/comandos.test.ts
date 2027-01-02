import { expect, it } from 'vitest'

import { comandoDaChave } from './comandos'

it('entrega a chave como bytes', () => {
  expect(comandoDaChave('0a'.repeat(32))).toBe(`PRAGMA key = "x'${'0a'.repeat(32)}'"`)
})

it.each(['', 'password', '0A'.repeat(32), `${'0a'.repeat(31)}'"`, '0a'.repeat(33)])(
  'recusa %j sem mostrar a chave no erro',
  (chave) => {
    expect(() => comandoDaChave(chave)).toThrow('A chave do banco está fora do formato')
  },
)
