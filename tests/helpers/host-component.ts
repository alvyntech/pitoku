import { createElement, type ReactNode } from 'react'

export type Props = { children?: ReactNode; [prop: string]: unknown }

/** A fake native component: keeps the name and the props for the test to read. */
export function hostComponent(name: string) {
  const HostComponent = (props: Props) => createElement(name, props)
  HostComponent.displayName = name
  return HostComponent
}
