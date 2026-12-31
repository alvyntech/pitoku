import { somarDias, type Data } from './data'

/** Os dois dias entram no período. */
export type Periodo = { inicio: Data; fim: Data }

export const PERIODOS_PRONTOS = ['quatro_semanas', 'doze_semanas', 'este_ano'] as const
export type PeriodoPronto = (typeof PERIODOS_PRONTOS)[number]

/** Todos acabam hoje e contam o dia de hoje. */
export function periodoPronto(qual: PeriodoPronto, hoje: Data): Periodo {
  const inicios: Record<PeriodoPronto, Data> = {
    quatro_semanas: somarDias(hoje, -27),
    doze_semanas: somarDias(hoje, -83),
    este_ano: `${hoje.slice(0, 4)}-01-01`,
  }
  return { inicio: inicios[qual], fim: hoje }
}
