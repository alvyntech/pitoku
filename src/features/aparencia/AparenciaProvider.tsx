import { createContext, use, useLayoutEffect, useState, type ReactNode } from 'react'
import { Appearance } from 'react-native'

import { saveAppearance, loadAppearance } from '@/data/appearance/file'
import { ReducedMotionContext } from '@/design-system/useReduceMotion'
import type { AppearancePreference } from '@/domain/appearance'

type Valor = {
  aparencia: AppearancePreference
  /** Vale na hora. Devolve `false` se não deu para guardar para a próxima abertura. */
  mudarAparencia: (mudanca: Partial<AppearancePreference>) => boolean
  /** Lê de novo o que está no aparelho. Depois de apagar tudo, volta ao padrão. */
  relerAparencia: () => void
}

const Contexto = createContext<Valor | null>(null)

const MODO = { system: 'auto', light: 'light', dark: 'dark' } as const

export function AparenciaProvider({ children }: { children: ReactNode }) {
  const [aparencia, setAparencia] = useState(loadAppearance)
  const { theme: tema, motion: movimento } = aparencia

  // Muda o modo do app inteiro: as nossas cores, o teclado, o calendário e as perguntas do sistema.
  useLayoutEffect(() => Appearance.setColorScheme(MODO[tema]), [tema])

  function mudarAparencia(mudanca: Partial<AppearancePreference>) {
    const nova = { ...aparencia, ...mudanca }
    setAparencia(nova)
    return saveAppearance(nova)
  }

  return (
    <Contexto
      value={{ aparencia, mudarAparencia, relerAparencia: () => setAparencia(loadAppearance()) }}
    >
      <ReducedMotionContext value={movimento === 'reduced'}>{children}</ReducedMotionContext>
    </Contexto>
  )
}

export function useAparencia(): Valor {
  const valor = use(Contexto)
  if (!valor) throw new Error('Falta o AparenciaProvider em volta da tela')
  return valor
}
