import type { Terms } from '@/domain/region'
import { ptBR } from './pt-BR'

/** O português define as chaves. Outro idioma que esqueça uma delas não compila. */
export type Texts = ReturnType<typeof ptBR>

export const LANGUAGES = {
  'pt-BR': ptBR,
} satisfies Record<string, (terms: Terms) => Texts>
