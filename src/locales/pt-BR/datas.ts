import { dateOf, previousDay, weekdayOf, type IsoDate } from '@/domain/date'
import { endOfWeek } from '@/domain/review'

const DIAS = [
  'domingo',
  'segunda-feira',
  'terça-feira',
  'quarta-feira',
  'quinta-feira',
  'sexta-feira',
  'sábado',
]
const MESES = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
]

const partes = (data: IsoDate) => data.split('-').map(Number) as [number, number, number]
const doAno = (data: IsoDate, hoje: IsoDate) =>
  data.slice(0, 4) === hoje.slice(0, 4) ? '' : ` de ${partes(data)[0]}`

const diaEMes = (data: IsoDate) => {
  const [, mes, dia] = partes(data)
  return `${dia === 1 ? '1º' : dia} de ${MESES[mes - 1]}`
}

const porExtenso = (data: IsoDate, hoje: IsoDate) =>
  `${DIAS[weekdayOf(data)]}, ${diaEMes(data)}${doAno(data, hoje)}`

// O ano só aparece quando não é o atual.
export const datas = () => ({
  porExtenso,
  /** Um instante do banco, em UTC, no dia e na hora do aparelho. */
  comHora(instante: string, hoje: IsoDate) {
    const local = new Date(instante)
    const minutos = String(local.getMinutes()).padStart(2, '0')
    return `${porExtenso(dateOf(local), hoje)}, ${local.getHours()}:${minutos}`
  },
  /** De segunda a domingo, a partir da segunda-feira. O que os dois dias têm em comum aparece uma vez. */
  semana(segunda: IsoDate, hoje: IsoDate) {
    const domingo = endOfWeek(segunda)
    const fim = `${diaEMes(domingo)}${doAno(domingo, hoje)}`
    if (segunda.slice(0, 4) !== domingo.slice(0, 4))
      return `${diaEMes(segunda)} de ${partes(segunda)[0]} a ${diaEMes(domingo)} de ${partes(domingo)[0]}`
    if (segunda.slice(0, 7) !== domingo.slice(0, 7)) return `${diaEMes(segunda)} a ${fim}`
    const dia = partes(segunda)[2]
    return `${dia === 1 ? '1º' : dia} a ${fim}`
  },
  curta(data: IsoDate, hoje: IsoDate) {
    if (data === hoje) return 'Hoje'
    if (data === previousDay(hoje)) return 'Ontem'
    const [, mes, dia] = partes(data)
    return `${dia} de ${MESES[mes - 1]!.slice(0, 3)}${doAno(data, hoje)}`
  },
})
