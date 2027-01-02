import { act, type ReactElement } from 'react'
import { createRoot, type TestInstance } from 'test-renderer'

import { fakeSystem } from './react-native'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

/** What a ref receives: only the device methods that the app calls. */
function fakeRef(node: TestInstance) {
  if (node.type === 'TextInput') return { focus: () => fakeSystem.focuses.push(nameOf(node)) }
  if (node.type === 'ScrollView')
    return { scrollTo: ({ y }: { y: number }) => fakeSystem.scrolls.push(y) }
}

const roots = new Set<ReturnType<typeof createRoot>>()

export async function render(element: ReactElement) {
  const root = createRoot({ createRefValue: fakeRef })
  roots.add(root)
  await act(async () => root.render(element))
  return root.container
}

/** Unmounts everything the test opened. Without this, a screen from one test still reacts to the next. */
export async function unmountAll() {
  await act(async () => roots.forEach((root) => root.unmount()))
  roots.clear()
}

export type Style = Record<string, unknown>

/** Merges the styles into a single object, as React Native does. */
export function styleOf(node: TestInstance, pressed = false): Style {
  const join = (style: unknown): Style => {
    if (typeof style === 'function') return join(style({ pressed }))
    if (Array.isArray(style)) return Object.assign({}, ...style.map(join))
    return (style || {}) as Style
  }
  return join(node.props.style)
}

export const textOf = (node: TestInstance): string =>
  node.children.map((child) => (typeof child === 'string' ? child : textOf(child))).join('')

export const findAll = (node: TestInstance, ...types: string[]) =>
  node.queryAll(({ type }) => types.includes(type))

const rootOf = (node: TestInstance): TestInstance => (node.parent ? rootOf(node.parent) : node)

/** What the screen reader says first: the label, the text Android links to the field or what is inside. */
export function nameOf(node: TestInstance): string {
  const { accessibilityLabel, accessibilityLabelledBy } = node.props
  if (typeof accessibilityLabel === 'string') return accessibilityLabel
  if (typeof accessibilityLabelledBy !== 'string') return textOf(node)
  return findAll(rootOf(node), 'Text')
    .filter(({ props }) => props.nativeID === accessibilityLabelledBy)
    .map(textOf)
    .join('')
}

/** The options of an `OptionList`. The role differs on iPhone, but only options say if they are checked. */
export const optionsOf = (node: TestInstance) =>
  findAll(node, 'Pressable').filter((item) => isChecked(item) !== undefined)
export function isChecked({ props }: TestInstance) {
  const state = props.accessibilityState as { checked?: boolean; selected?: boolean } | undefined
  return state?.checked ?? state?.selected
}

export function find(node: TestInstance, type: string, text: string) {
  const found = findAll(node, type).find((item) => nameOf(item) === text || textOf(item) === text)
  if (!found) throw new Error(`Found no ${type} with “${text}”`)
  return found
}

export async function press(node: TestInstance, type: string, text: string) {
  const target = find(node, type, text)
  if (target.props.disabled) return
  await act(async () => (target.props.onPress as () => void)())
}
