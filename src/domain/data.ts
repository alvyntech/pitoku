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

export function conferirData(data: Data, campo = 'data'): Data {
  if (!emUtc(data)) throw new DadosInvalidos(campo)
  return data
}

/** A segunda-feira da semana desta data. É ela que identifica a semana na revisão dos apoios. */
export function inicioDaSemana(data: Data): Data {
  const utc = emUtc(data)
  if (!utc) throw new DadosInvalidos('semana')
  utc.setUTCDate(utc.getUTCDate() - ((utc.getUTCDay() + 6) % 7))
  return utc.toISOString().slice(0, 10)
}
