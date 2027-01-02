import type { TestInstance } from 'test-renderer'

import { styleOf, textOf } from './render'

export const ancestors = (node: TestInstance): TestInstance[] =>
  node.parent ? [node.parent, ...ancestors(node.parent)] : []

/** The nearest background behind the element, with the buttons released or pressed. */
export function backgroundOf(node: TestInstance, pressed: boolean) {
  const color = ancestors(node)
    .map((item) => styleOf(item, pressed).backgroundColor)
    .find(Boolean)
  if (!color) throw new Error(`No background behind “${textOf(node)}”`)
  return color as string
}

export const isVeil = (node: TestInstance) => styleOf(node).position === 'absolute'
