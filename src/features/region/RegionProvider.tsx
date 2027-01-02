import { createContext, type ReactNode, useContext, useState } from 'react'
import type { Region } from '@/domain/region'
import { LANGUAGES, type Texts } from '@/locales'
import { DEFAULT_REGION } from '@/regions'

type ContextValue = {
  region: Region
  texts: Texts
  /** Changes only what is displayed. The caller saves the code in the profile. */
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
  if (!value) throw new Error('RegionProvider is missing around the screen')
  return value
}

/** The interface texts, already with the terms of the current region. */
export const useTexts = () => useRegion().texts
