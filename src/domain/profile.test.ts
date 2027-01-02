import { expect, it } from 'vitest'

import { prepareProfile } from './profile'

const leo = { nickname: 'Léo', grade: 8, region: 'br' }

it('removes the spaces around the nickname', () => {
  expect(prepareProfile({ ...leo, nickname: '  Léo ' })).toEqual(leo)
})

it.each([
  ['nickname', { nickname: '  ' }],
  ['grade', { grade: -1 }],
  ['grade', { grade: 1.5 }],
  ['region', { region: '' }],
])('rejects %s in %j', (field, change) => {
  expect(() => prepareProfile({ ...leo, ...change })).toThrow(`Dados inválidos: ${field}`)
})
