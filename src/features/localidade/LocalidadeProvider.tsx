import { createContext, type ReactNode, useContext, useState } from 'react'
import type { Localidade } from '@/domain/localidade'
import { IDIOMAS, type Textos } from '@/locales'
import { LOCALIDADE_PADRAO } from '@/localidades'

type Valor = {
  localidade: Localidade
  textos: Textos
  /** Muda só o que aparece. Quem chama guarda o código no perfil. */
  trocarLocalidade: (localidade: Localidade) => void
}

const Contexto = createContext<Valor | null>(null)

export function LocalidadeProvider({ children }: { children: ReactNode }) {
  const [localidade, trocarLocalidade] = useState<Localidade>(LOCALIDADE_PADRAO)
  const textos = IDIOMAS['pt-BR'](localidade.termos)

  return <Contexto value={{ localidade, textos, trocarLocalidade }}>{children}</Contexto>
}

export function useLocalidade() {
  const valor = useContext(Contexto)
  if (!valor) throw new Error('Falta o LocalidadeProvider em volta da tela')
  return valor
}

/** Os textos da interface, já com os termos da localidade atual. */
export const useTextos = () => useLocalidade().textos
