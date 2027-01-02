import { expect, it } from 'vitest'

import { aparenciaDe, APARENCIA_PADRAO } from './appearance'

it('mantém o que foi escolhido, e nada além disso', () => {
  const escolhida = { tema: 'escuro', movimento: 'reduzido' }
  expect(aparenciaDe({ ...escolhida, apelido: 'Léo' })).toEqual(escolhida)
})

it.each([null, undefined, 'escuro', 3, [], {}, { tema: 'roxo', movimento: true }])(
  'segue o aparelho quando o guardado é %j',
  (guardado) => expect(aparenciaDe(guardado)).toEqual(APARENCIA_PADRAO),
)

it('um valor desconhecido não derruba o outro', () => {
  expect(aparenciaDe({ tema: 'roxo', movimento: 'reduzido' })).toEqual({
    tema: 'sistema',
    movimento: 'reduzido',
  })
})
