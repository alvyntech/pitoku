import { createContext, use, useLayoutEffect, useState, type ReactNode } from 'react'
import { Appearance } from 'react-native'

import { saveAppearance, loadAppearance } from '@/data/appearance/file'
import { ReducedMotionContext } from '@/design-system/useReduceMotion'
import type { AppearancePreference } from '@/domain/appearance'

type ContextValue = {
  appearance: AppearancePreference
  /** Applies at once. Returns `false` if it could not be saved for the next time the app opens. */
  changeAppearance: (change: Partial<AppearancePreference>) => boolean
  /** Reads again what is on the device. After everything is erased, goes back to the default. */
  reloadAppearance: () => void
}

const Context = createContext<ContextValue | null>(null)

const SCHEMES = { system: 'auto', light: 'light', dark: 'dark' } as const

export function AppearanceProvider({ children }: { children: ReactNode }) {
  const [appearance, setAppearance] = useState(loadAppearance)
  const { theme, motion } = appearance

  // Changes the mode of the whole app: our colors, the keyboard, the calendar and the system
  // prompts.
  useLayoutEffect(() => Appearance.setColorScheme(SCHEMES[theme]), [theme])

  function changeAppearance(change: Partial<AppearancePreference>) {
    const next = { ...appearance, ...change }
    setAppearance(next)
    return saveAppearance(next)
  }

  return (
    <Context
      value={{
        appearance,
        changeAppearance,
        reloadAppearance: () => setAppearance(loadAppearance()),
      }}
    >
      <ReducedMotionContext value={motion === 'reduced'}>{children}</ReducedMotionContext>
    </Context>
  )
}

export function useAppearance(): ContextValue {
  const value = use(Context)
  if (!value) throw new Error('AppearanceProvider is missing around the screen')
  return value
}
