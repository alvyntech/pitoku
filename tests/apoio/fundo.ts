import type { TestInstance } from 'test-renderer'

import { estiloDe, textoDe } from './renderizar'

export const ancestrais = (no: TestInstance): TestInstance[] =>
  no.parent ? [no.parent, ...ancestrais(no.parent)] : []

/** O fundo mais próximo atrás do elemento, com os botões soltos ou pressionados. */
export function fundoDe(no: TestInstance, pressed: boolean) {
  const cor = ancestrais(no)
    .map((item) => estiloDe(item, pressed).backgroundColor)
    .find(Boolean)
  if (!cor) throw new Error(`Sem fundo atrás de “${textoDe(no)}”`)
  return cor as string
}

export const ehVeu = (no: TestInstance) => estiloDe(no).position === 'absolute'
