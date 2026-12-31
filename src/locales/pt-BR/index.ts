import type { Termos } from '@/domain/localidade'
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
import { plano } from './plano'
import { registro } from './registro'
import { resumo } from './resumo'
import { reuniao } from './reuniao'
import { semana } from './semana'
import { sobre } from './sobre'

// Uma linha por funcionalidade, em ordem alfabética.
export const ptBR = (termos: Termos) => ({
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
  plano: plano(termos),
  registro: registro(termos),
  resumo: resumo(termos),
  reuniao: reuniao(),
  semana: semana(),
  sobre: sobre(),
})
