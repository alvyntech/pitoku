import { createElement, type ReactNode } from 'react'

export type Props = { children?: ReactNode; [prop: string]: unknown }

/** Um componente nativo de mentira: guarda o nome e as props para o teste ler. */
export function peca(nome: string) {
  const Peca = (props: Props) => createElement(nome, props)
  Peca.displayName = nome
  return Peca
}
