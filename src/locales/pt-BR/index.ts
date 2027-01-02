import type { Terms } from '@/domain/region'
import { ajuda } from './ajuda'
import { ajustes } from './ajustes'
import { apagar } from './apagar'
import { banco } from './banco'
import { boasVindas } from './boasVindas'
import { copia } from './copia'
import { datas } from './datas'
import { diario } from './diario'
import { hoje } from './hoje'
import { navegacao } from './navegacao'
import { plano } from './plan'
import { registro } from './entry'
import { resumo } from './summary'
import { reuniao } from './reuniao'
import { semana } from './weeklyReview'
import { sobre } from './sobre'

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
