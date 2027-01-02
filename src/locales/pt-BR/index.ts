import type { Terms } from '@/domain/region'
import { ajuda } from './help'
import { ajustes } from './settings'
import { apagar } from './erase'
import { banco } from './database'
import { boasVindas } from './onboarding'
import { copia } from './backup'
import { datas } from './dates'
import { diario } from './diary'
import { hoje } from './today'
import { navegacao } from './navigation'
import { plano } from './plan'
import { registro } from './entry'
import { resumo } from './summary'
import { reuniao } from './meeting'
import { semana } from './weeklyReview'
import { sobre } from './about'

// Uma linha por funcionalidade, em ordem alfabética.
export const ptBR = (termos: Terms) => ({
  ajuda: ajuda(termos),
  ajustes: ajustes(termos),
  apagar: apagar(),
  banco: banco(),
  boasVindas: boasVindas(termos),
  copia: copia(),
  datas: datas(),
  diario: diario(),
  hoje: hoje(),
  navegacao: navegacao(),
  plan: plano(termos),
  entry: registro(termos),
  summary: resumo(termos),
  reuniao: reuniao(),
  weeklyReview: semana(),
  sobre: sobre(),
})
