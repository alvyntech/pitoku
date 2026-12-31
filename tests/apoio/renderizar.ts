import { act, type ReactElement } from 'react'
import { createRoot, type TestInstance } from 'test-renderer'

import { sistema } from './react-native'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

/** O que uma ref recebe: só os métodos do aparelho que o app chama. */
function refDeMentira(no: TestInstance) {
  if (no.type === 'TextInput')
    return { focus: () => sistema.focos.push(no.props.accessibilityLabel as string) }
  if (no.type === 'ScrollView')
    return { scrollTo: ({ y }: { y: number }) => sistema.rolagens.push(y) }
}

const raizes = new Set<ReturnType<typeof createRoot>>()

export async function renderizar(elemento: ReactElement) {
  const raiz = createRoot({ createRefValue: refDeMentira })
  raizes.add(raiz)
  await act(async () => raiz.render(elemento))
  return raiz.container
}

/** Desmonta tudo o que o teste abriu. Sem isto, uma tela de um teste ainda reage ao seguinte. */
export async function desmontarTudo() {
  await act(async () => raizes.forEach((raiz) => raiz.unmount()))
  raizes.clear()
}

export type Estilo = Record<string, unknown>

/** Junta os estilos em um objeto só, como o React Native faz. */
export function estiloDe(no: TestInstance, pressed = false): Estilo {
  const juntar = (estilo: unknown): Estilo => {
    if (typeof estilo === 'function') return juntar(estilo({ pressed }))
    if (Array.isArray(estilo)) return Object.assign({}, ...estilo.map(juntar))
    return (estilo || {}) as Estilo
  }
  return juntar(no.props.style)
}

export const textoDe = (no: TestInstance): string =>
  no.children.map((filho) => (typeof filho === 'string' ? filho : textoDe(filho))).join('')

export const todos = (no: TestInstance, ...tipos: string[]) =>
  no.queryAll(({ type }) => tipos.includes(type))

export function achar(no: TestInstance, tipo: string, texto: string) {
  const achado = todos(no, tipo).find(
    (item) => item.props.accessibilityLabel === texto || textoDe(item) === texto,
  )
  if (!achado) throw new Error(`Não achei ${tipo} com “${texto}”`)
  return achado
}

export async function tocar(no: TestInstance, tipo: string, texto: string) {
  const alvo = achar(no, tipo, texto)
  if (alvo.props.disabled) return
  await act(async () => (alvo.props.onPress as () => void)())
}
