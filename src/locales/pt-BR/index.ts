import type { Termos } from '@/domain/localidade'
import { inicio } from './inicio'

// Uma linha por funcionalidade, em ordem alfabética.
export const ptBR = (termos: Termos) => ({
  inicio: inicio(termos),
})
