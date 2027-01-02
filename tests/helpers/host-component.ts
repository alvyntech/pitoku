import { createElement, type ReactNode } from 'react'

export type Props = { children?: ReactNode; [prop: string]: unknown }

/** Um componente nativo de mentira: guarda o nome e as props para o teste ler. */
export function hostComponent(name: string) {
  const HostComponent = (props: Props) => createElement(name, props)
  HostComponent.displayName = name
  return HostComponent
}
