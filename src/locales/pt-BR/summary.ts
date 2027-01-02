import type { IsoDate } from '@/domain/date'
import type { Terms } from '@/domain/region'

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`
const hours = (n: number) => `${String(n).replace('.', ',')} h`
const fullDate = (date: IsoDate) => date.split('-').reverse().join('/')

/** What is written in the document the family takes to the school. */
export const summary = ({ planLabel }: Terms) => ({
  title: `Reunião escolar · ${planLabel}`,
  period: (start: IsoDate, end: IsoDate) => `${fullDate(start)} a ${fullDate(end)}`,
  day: (date: IsoDate, withYear: boolean) =>
    withYear ? fullDate(date) : fullDate(date).slice(0, 5),
  sections: {
    worked: {
      title: 'O que funcionou',
      empty: 'Ainda não há exemplos registrados neste período.',
    },
    days: { title: 'Dias na escola', empty: 'Nenhum dia registrado neste período.' },
    incidents: { title: 'Incidentes', empty: 'Nenhum incidente registrado neste período.' },
    chats: {
      title: 'Conversas com a escola',
      empty: 'Nenhuma conversa registrada neste período.',
    },
    supports: { title: 'Apoios nas semanas do período', empty: 'Nenhum apoio no plano.' },
    goals: { title: 'Metas e perguntas', empty: 'Nenhuma meta no plano.' },
  },
  /** For when the family hid every example: saying that there are no entries would be false. */
  noExamples: 'Nenhum exemplo incluído neste resumo.',
  fullDays: (n: number) => count(n, 'dia completo', 'dias completos'),
  shortDays: (n: number) => count(n, 'dia encurtado', 'dias encurtados'),
  stayHomeRequests: (n: number) =>
    count(n, 'pedido para ficar em casa', 'pedidos para ficar em casa'),
  /** The total. “Informadas” because not every short day has the hours. */
  reportedHours: (n: number) => `${hours(n)} informadas fora da escola`,
  hoursOut: (n: number) => `${hours(n)} fora da escola`,
  repliedOn: (day: string) => `Respondida em ${day}`,
  supportAnswer: (answer: string, weeks: number) =>
    `${answer} (${count(weeks, 'semana', 'semanas')})`,
  unansweredSupport: 'sem marcação neste período',
  more: (n: number) => `Mais ${count(n, 'item', 'itens')} no texto completo.`,
  notice(omitted: number, truncated: number) {
    const omittedText = count(
      omitted,
      'item ficou fora desta página',
      'itens ficaram fora desta página',
    )
    const sentence =
      omitted === 0
        ? count(truncated, 'item aparece só em parte', 'itens aparecem só em parte')
        : truncated === 0
          ? omittedText
          : `${omittedText} e ${count(truncated, 'aparece só em parte', 'aparecem só em parte')}`
    return `${sentence}. O texto completo traz tudo.`
  },
  signature: 'Registro da família',
})
