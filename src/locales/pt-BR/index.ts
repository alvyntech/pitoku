import type { Termos } from '@/domain/localidade'
import { banco } from './banco'
import { inicio } from './inicio'

// Uma linha por funcionalidade, em ordem alfabética.
export const ptBR = (termos: Termos) => ({
  banco: banco(),
  inicio: inicio(termos),
})
