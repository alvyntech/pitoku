import { expect, it } from 'vitest'

import { keyCommand } from './commands'

it('delivers the key as bytes', () => {
  expect(keyCommand('0a'.repeat(32))).toBe(`PRAGMA key = "x'${'0a'.repeat(32)}'"`)
})

it.each(['', 'password', '0A'.repeat(32), `${'0a'.repeat(31)}'"`, '0a'.repeat(33)])(
  'rejects %j without showing the key in the error',
  (key) => {
    expect(() => keyCommand(key)).toThrow('A chave do banco está fora do formato')
  },
)
