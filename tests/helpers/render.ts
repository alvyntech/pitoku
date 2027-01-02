import { act, type ReactElement } from 'react'
import { createRoot, type TestInstance } from 'test-renderer'

import { fakeSystem } from './react-native'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

/** O que uma ref recebe: só os métodos do aparelho que o app chama. */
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

/** Desmonta tudo o que o teste abriu. Sem isto, uma tela de um teste ainda reage ao seguinte. */
export async function unmountAll() {
  await act(async () => roots.forEach((root) => root.unmount()))
  roots.clear()
}

export type Style = Record<string, unknown>

/** Junta os estilos em um objeto só, como o React Native faz. */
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

/** O que o leitor de tela diz primeiro: o rótulo, o texto que o Android liga ao campo ou o que está dentro. */
export function nameOf(node: TestInstance): string {
  const { accessibilityLabel, accessibilityLabelledBy } = node.props
  if (typeof accessibilityLabel === 'string') return accessibilityLabel
  if (typeof accessibilityLabelledBy !== 'string') return textOf(node)
  return findAll(rootOf(node), 'Text')
    .filter(({ props }) => props.nativeID === accessibilityLabelledBy)
    .map(textOf)
    .join('')
}

/** As opções de uma `OptionList`. O papel muda no iPhone, mas só elas dizem se estão marcadas. */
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
