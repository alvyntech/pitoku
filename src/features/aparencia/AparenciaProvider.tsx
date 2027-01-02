import { createContext, use, useLayoutEffect, useState, type ReactNode } from 'react'
import { Appearance } from 'react-native'

import { guardarAparencia, lerAparencia } from '@/data/aparencia/arquivo'
import { SemMovimento } from '@/design-system/useReduzirMovimento'
import type { Aparencia } from '@/domain/appearance'

type Valor = {
  aparencia: Aparencia
  /** Vale na hora. Devolve `false` se não deu para guardar para a próxima abertura. */
  mudarAparencia: (mudanca: Partial<Aparencia>) => boolean
  /** Lê de novo o que está no aparelho. Depois de apagar tudo, volta ao padrão. */
  relerAparencia: () => void
}

const Contexto = createContext<Valor | null>(null)

const MODO = { sistema: 'auto', claro: 'light', escuro: 'dark' } as const

export function AparenciaProvider({ children }: { children: ReactNode }) {
  const [aparencia, setAparencia] = useState(lerAparencia)
  const { tema, movimento } = aparencia

  // Muda o modo do app inteiro: as nossas cores, o teclado, o calendário e as perguntas do sistema.
  useLayoutEffect(() => Appearance.setColorScheme(MODO[tema]), [tema])

  function mudarAparencia(mudanca: Partial<Aparencia>) {
    const nova = { ...aparencia, ...mudanca }
    setAparencia(nova)
    return guardarAparencia(nova)
  }

  return (
    <Contexto
      value={{ aparencia, mudarAparencia, relerAparencia: () => setAparencia(lerAparencia()) }}
    >
      <SemMovimento value={movimento === 'reduzido'}>{children}</SemMovimento>
    </Contexto>
  )
}

export function useAparencia(): Valor {
  const valor = use(Contexto)
  if (!valor) throw new Error('Falta o AparenciaProvider em volta da tela')
  return valor
}
