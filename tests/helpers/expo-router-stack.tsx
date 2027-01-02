// The header that the system draws, for the `Stack` of each fake expo-router. It becomes elements beside the
// content, so that a test finds the title and presses the buttons as in the rest of the screen.
import { Children, createElement, isValidElement, type ReactNode } from 'react'

import type { Props } from './host-component'

/** Inside a screen, it sets the title. In a layout, with a name, it sets the options of a route. */
const Screen = (props: Props) =>
  typeof props.name === 'string'
    ? createElement('Screen', props)
    : createElement(
        'Header',
        { accessibilityRole: 'header' },
        (props.options as { title: string }).title,
      )

/** The system gives it the role, and a target of its own size. */
const Button = ({ icon, ...props }: Props) =>
  createElement('Pressable', {
    ...props,
    symbol: icon,
    accessibilityRole: 'button',
    style: { minHeight: 48, minWidth: 48 },
  })

type ToolbarProps = { placement: 'left' | 'right'; asChild?: boolean; children: ReactNode }

/** On a device, a child that is not one of its own items disappears without an error. Here it fails. */
const Toolbar = Object.assign(
  ({ placement, asChild, children }: ToolbarProps) => {
    if (!asChild)
      for (const child of Children.toArray(children))
        if (!isValidElement(child) || child.type !== Button)
          throw new Error('Stack.Toolbar only reads its own items as direct children')
    return createElement('Toolbar', { placement }, children)
  },
  { Button },
)

export const stackParts = { Screen, Toolbar }
