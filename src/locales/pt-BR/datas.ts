import { diaAnterior, diaDaSemana, type Data } from '@/domain/data'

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

const partes = (data: Data) => data.split('-').map(Number) as [number, number, number]
const doAno = (data: Data, hoje: Data) =>
  data.slice(0, 4) === hoje.slice(0, 4) ? '' : ` de ${partes(data)[0]}`

// O ano só aparece quando não é o atual.
export const datas = () => ({
  porExtenso(data: Data, hoje: Data) {
    const [, mes, dia] = partes(data)
    const diaDoMes = dia === 1 ? '1º' : dia
    return `${DIAS[diaDaSemana(data)]}, ${diaDoMes} de ${MESES[mes - 1]}${doAno(data, hoje)}`
  },
  curta(data: Data, hoje: Data) {
    if (data === hoje) return 'Hoje'
    if (data === diaAnterior(hoje)) return 'Ontem'
    const [, mes, dia] = partes(data)
    return `${dia} de ${MESES[mes - 1]!.slice(0, 3)}${doAno(data, hoje)}`
  },
})
