import { createContext, use, useLayoutEffect, useState, type ReactNode } from 'react'
import { Appearance } from 'react-native'

import { saveAppearance, loadAppearance } from '@/data/appearance/file'
import { ReducedMotionContext } from '@/design-system/useReduceMotion'
import type { AppearancePreference } from '@/domain/appearance'

type ContextValue = {
  appearance: AppearancePreference
  /** Vale na hora. Devolve `false` se não deu para guardar para a próxima abertura. */
  changeAppearance: (change: Partial<AppearancePreference>) => boolean
  /** Lê de novo o que está no aparelho. Depois de apagar tudo, volta ao padrão. */
  reloadAppearance: () => void
}

const Context = createContext<ContextValue | null>(null)

const SCHEMES = { system: 'auto', light: 'light', dark: 'dark' } as const

export function AppearanceProvider({ children }: { children: ReactNode }) {
  const [appearance, setAppearance] = useState(loadAppearance)
  const { theme, motion } = appearance

  // Muda o modo do app inteiro: as nossas cores, o teclado, o calendário e as perguntas do sistema.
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
  if (!value) throw new Error('Falta o AparenciaProvider em volta da tela')
  return value
}
