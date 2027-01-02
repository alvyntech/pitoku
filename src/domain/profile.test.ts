import { expect, it } from 'vitest'

import { prepararPerfil } from './profile'

const leo = { apelido: 'Léo', anoEscolar: 8, localidade: 'br' }

it('tira os espaços em volta do apelido', () => {
  expect(prepararPerfil({ ...leo, apelido: '  Léo ' })).toEqual(leo)
})

it.each([
  ['apelido', { apelido: '  ' }],
  ['anoEscolar', { anoEscolar: -1 }],
  ['anoEscolar', { anoEscolar: 1.5 }],
  ['localidade', { localidade: '' }],
])('recusa %s em %j', (campo, mudanca) => {
  expect(() => prepararPerfil({ ...leo, ...mudanca })).toThrow(`Dados inválidos: ${campo}`)
})
