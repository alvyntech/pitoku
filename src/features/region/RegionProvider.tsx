import { createContext, type ReactNode, useContext, useState } from 'react'
import type { Region } from '@/domain/region'
import { LANGUAGES, type Texts } from '@/locales'
import { DEFAULT_REGION } from '@/regions'

type ContextValue = {
  region: Region
  texts: Texts
  /** Muda só o que aparece. Quem chama guarda o código no perfil. */
  switchRegion: (region: Region) => void
}

const Context = createContext<ContextValue | null>(null)

export function RegionProvider({ children }: { children: ReactNode }) {
  const [region, switchRegion] = useState<Region>(DEFAULT_REGION)
  const texts = LANGUAGES['pt-BR'](region.terms)

  return <Context value={{ region, texts, switchRegion }}>{children}</Context>
}

export function useRegion() {
  const value = useContext(Context)
  if (!value) throw new Error('Falta o LocalidadeProvider em volta da tela')
  return value
}

/** Os textos da interface, já com os termos da localidade atual. */
export const useTexts = () => useRegion().texts
