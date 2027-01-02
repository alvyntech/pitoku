import { describe, expect, it } from 'vitest'

import { conferirInstante, conferirSenhaNova, nomeDaCopia, prepararSenha } from './backup'

describe('a senha de uma cópia nova', () => {
  it.each([
    ['com dez caracteres', 'girafa azu', 'girafa azu', null],
    ['com nove caracteres', 'girafa az', 'girafa az', 'curta'],
    ['com emoji, que conta como um só', '🦒🦒🦒🦒🦒', '🦒🦒🦒🦒🦒', 'curta'],
    ['escrita diferente na segunda vez', 'girafa azul', 'girafa azul ', 'diferente'],
  ])('%s', (_caso, senha, repetida, problema) => {
    expect(conferirSenhaNova(senha, repetida)).toBe(problema)
  })

  it('é a mesma com o acento junto ou separado da letra', () => {
    expect('maçã'.normalize('NFD')).not.toBe('maçã'.normalize('NFC'))
    expect(prepararSenha('maçã'.normalize('NFD'))).toBe(prepararSenha('maçã'.normalize('NFC')))
  })

  it('mantém espaços e maiúsculas', () => {
    expect(prepararSenha(' Girafa  Azul ')).toBe(' Girafa  Azul ')
  })
})

it('o nome do arquivo traz só o dia, no fuso do aparelho', () => {
  expect(nomeDaCopia(new Date(2026, 2, 5, 23, 59))).toBe('pitoku-2026-03-05.pitoku')
})

it.each([undefined, 12, 'ontem'])('recusa %s como o instante da cópia', (instante) => {
  expect(() => conferirInstante(instante, 'criadaEm')).toThrow('Dados inválidos: criadaEm')
})
