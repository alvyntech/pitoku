import type { Terms } from '@/domain/region'
import { ptBR } from './pt-BR'

/** Portuguese defines the keys. Another language that misses one of them does not compile. */
export type Texts = ReturnType<typeof ptBR>

export const LANGUAGES = {
  'pt-BR': ptBR,
} satisfies Record<string, (terms: Terms) => Texts>
