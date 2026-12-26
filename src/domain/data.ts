import { DadosInvalidos } from './dados-invalidos'

/** Um dia do calendário, em AAAA-MM-DD. Não tem hora nem fuso. */
export type Data = string

const FORMATO = /^(\d{4})-(\d{2})-(\d{2})$/

// As contas usam UTC só para não depender do fuso nem do horário de verão do aparelho.
function emUtc(data: Data): Date | null {
  const partes = FORMATO.exec(data)
  if (!partes) return null
  const utc = new Date(Date.UTC(Number(partes[1]), Number(partes[2]) - 1, Number(partes[3])))
  // 30 de fevereiro vira 2 de março, e a volta não bate.
  return utc.toISOString().slice(0, 10) === data ? utc : null
}

export const dataValida = (data: string): boolean => emUtc(data) !== null

export function conferirData(data: Data, campo = 'data'): Data {
  if (!dataValida(data)) throw new DadosInvalidos(campo)
  return data
}

/** O dia do calendário em que este instante cai no fuso do aparelho. */
export function dataDe(instante: Date): Data {
  const ano = String(instante.getFullYear()).padStart(4, '0')
  const mes = String(instante.getMonth() + 1).padStart(2, '0')
  const dia = String(instante.getDate()).padStart(2, '0')
  return conferirData(`${ano}-${mes}-${dia}`)
}

/** Meio-dia desta data no fuso do aparelho, longe da virada do dia e do horário de verão. */
export function instanteDe(data: Data): Date {
  const [ano, mes, dia] = conferirData(data).split('-').map(Number) as [number, number, number]
  return new Date(ano, mes - 1, dia, 12)
}

export const diaAnterior = (data: Data): Data => somarDias(data, -1)

/** Com um número negativo, volta no calendário. */
export function somarDias(data: Data, dias: number): Data {
  const utc = emUtc(conferirData(data))!
  utc.setUTCDate(utc.getUTCDate() + dias)
  return utc.toISOString().slice(0, 10)
}

/** De 0, domingo, a 6, sábado. */
export const diaDaSemana = (data: Data): number => emUtc(conferirData(data))!.getUTCDay()

/** A segunda-feira da semana desta data. É ela que identifica a semana na revisão dos apoios. */
export function inicioDaSemana(data: Data): Data {
  const utc = emUtc(data)
  if (!utc) throw new DadosInvalidos('semana')
  utc.setUTCDate(utc.getUTCDate() - ((utc.getUTCDay() + 6) % 7))
  return utc.toISOString().slice(0, 10)
}
