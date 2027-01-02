import type { IsoDate } from '@/domain/date'
import type { Terms } from '@/domain/region'

const contar = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`
const horas = (n: number) => `${String(n).replace('.', ',')} h`
const completa = (data: IsoDate) => data.split('-').reverse().join('/')

/** O que está escrito no documento que a família leva à escola. */
export const resumo = ({ planLabel: rotuloDoPlano }: Terms) => ({
  title: `Reunião escolar · ${rotuloDoPlano}`,
  period: (inicio: IsoDate, fim: IsoDate) => `${completa(inicio)} a ${completa(fim)}`,
  day: (data: IsoDate, comAno: boolean) => (comAno ? completa(data) : completa(data).slice(0, 5)),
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
  /** Quando a família escondeu todos os exemplos: dizer que não há registros seria falso. */
  semExemplos: 'Nenhum exemplo incluído neste resumo.',
  fullDays: (n: number) => contar(n, 'dia completo', 'dias completos'),
  shortDays: (n: number) => contar(n, 'dia encurtado', 'dias encurtados'),
  stayHomeRequests: (n: number) =>
    contar(n, 'pedido para ficar em casa', 'pedidos para ficar em casa'),
  /** A soma. “Informadas” porque nem todo dia encurtado tem as horas. */
  reportedHours: (n: number) => `${horas(n)} informadas fora da escola`,
  hoursOut: (n: number) => `${horas(n)} fora da escola`,
  repliedOn: (dia: string) => `Respondida em ${dia}`,
  supportAnswer: (resposta: string, semanas: number) =>
    `${resposta} (${contar(semanas, 'semana', 'semanas')})`,
  unansweredSupport: 'sem marcação neste período',
  more: (n: number) => `Mais ${contar(n, 'item', 'itens')} no texto completo.`,
  notice(fora: number, emParte: number) {
    const ficou = contar(fora, 'item ficou fora desta página', 'itens ficaram fora desta página')
    const frase =
      fora === 0
        ? contar(emParte, 'item aparece só em parte', 'itens aparecem só em parte')
        : emParte === 0
          ? ficou
          : `${ficou} e ${contar(emParte, 'aparece só em parte', 'aparecem só em parte')}`
    return `${frase}. O texto completo traz tudo.`
  },
  signature: 'Registro da família',
})
