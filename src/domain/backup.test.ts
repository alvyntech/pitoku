import { describe, expect, it } from 'vitest'

import { checkInstant, checkNewPassword, backupFileName, preparePassword } from './backup'

describe('the password of a new backup', () => {
  it.each([
    ['with ten characters', 'girafa azu', 'girafa azu', null],
    ['with nine characters', 'girafa az', 'girafa az', 'short'],
    ['with emoji, which counts as one', '🦒🦒🦒🦒🦒', '🦒🦒🦒🦒🦒', 'short'],
    ['written differently the second time', 'girafa azul', 'girafa azul ', 'mismatch'],
  ])('%s', (_testCase, password, repeated, problem) => {
    expect(checkNewPassword(password, repeated)).toBe(problem)
  })

  it('is the same with the accent joined to the letter or separate', () => {
    expect('maçã'.normalize('NFD')).not.toBe('maçã'.normalize('NFC'))
    expect(preparePassword('maçã'.normalize('NFD'))).toBe(preparePassword('maçã'.normalize('NFC')))
  })

  it('keeps spaces and capital letters', () => {
    expect(preparePassword(' Girafa  Azul ')).toBe(' Girafa  Azul ')
  })
})

it('the file name has only the day, in the time zone of the device', () => {
  expect(backupFileName(new Date(2026, 2, 5, 23, 59))).toBe('pitoku-2026-03-05.pitoku')
})

it.each([undefined, 12, 'ontem'])('rejects %s as the instant of the backup', (instant) => {
  expect(() => checkInstant(instant, 'createdAt')).toThrow('Dados inválidos: createdAt')
})
