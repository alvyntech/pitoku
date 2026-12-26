import type { Termos } from '@/domain/localidade'
import { ptBR } from './pt-BR'

/** O português define as chaves. Outro idioma que esqueça uma delas não compila. */
export type Textos = ReturnType<typeof ptBR>

export const IDIOMAS = {
  'pt-BR': ptBR,
} satisfies Record<string, (termos: Termos) => Textos>
