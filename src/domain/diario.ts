import type { Data } from './data'
import type { Registro } from './registro'

export type DiaDoDiario = { data: Data; registros: Registro[] }

/** Junta os registros de cada dia. Mantém a ordem recebida, que já vem do mais recente. */
export function agruparPorDia(registros: readonly Registro[]): DiaDoDiario[] {
  const dias: DiaDoDiario[] = []
  for (const registro of registros) {
    const ultimo = dias.at(-1)
    if (ultimo?.data === registro.data) ultimo.registros.push(registro)
    else dias.push({ data: registro.data, registros: [registro] })
  }
  return dias
}
