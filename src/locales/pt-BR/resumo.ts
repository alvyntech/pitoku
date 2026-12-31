import type { Data } from '@/domain/data'
import type { Termos } from '@/domain/localidade'

const contar = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`
const horas = (n: number) => `${String(n).replace('.', ',')} h`
const completa = (data: Data) => data.split('-').reverse().join('/')

/** O que está escrito no documento que a família leva à escola. */
export const resumo = ({ rotuloDoPlano }: Termos) => ({
  titulo: `Reunião escolar · ${rotuloDoPlano}`,
  periodo: (inicio: Data, fim: Data) => `${completa(inicio)} a ${completa(fim)}`,
  dia: (data: Data, comAno: boolean) => (comAno ? completa(data) : completa(data).slice(0, 5)),
  secoes: {
    funcionou: {
      titulo: 'O que funcionou',
      vazio: 'Ainda não há exemplos registrados neste período.',
    },
    dias: { titulo: 'Dias na escola', vazio: 'Nenhum dia registrado neste período.' },
    incidentes: { titulo: 'Incidentes', vazio: 'Nenhum incidente registrado neste período.' },
    conversas: {
      titulo: 'Conversas com a escola',
      vazio: 'Nenhuma conversa registrada neste período.',
    },
    apoios: { titulo: 'Apoios nas semanas do período', vazio: 'Nenhum apoio no plano.' },
    metas: { titulo: 'Metas e perguntas', vazio: 'Nenhuma meta no plano.' },
  },
  /** Quando a família escondeu todos os exemplos: dizer que não há registros seria falso. */
  semExemplos: 'Nenhum exemplo incluído neste resumo.',
  diasCompletos: (n: number) => contar(n, 'dia completo', 'dias completos'),
  diasEncurtados: (n: number) => contar(n, 'dia encurtado', 'dias encurtados'),
  pedidosParaFicarEmCasa: (n: number) =>
    contar(n, 'pedido para ficar em casa', 'pedidos para ficar em casa'),
  /** A soma. “Informadas” porque nem todo dia encurtado tem as horas. */
  horasInformadas: (n: number) => `${horas(n)} informadas fora da escola`,
  horasFora: (n: number) => `${horas(n)} fora da escola`,
  respondidaEm: (dia: string) => `Respondida em ${dia}`,
  respostaDoApoio: (resposta: string, semanas: number) =>
    `${resposta} (${contar(semanas, 'semana', 'semanas')})`,
  apoioSemResposta: 'sem marcação neste período',
  mais: (n: number) => `Mais ${contar(n, 'item', 'itens')} no texto completo.`,
  aviso(fora: number, emParte: number) {
    const ficou = contar(fora, 'item ficou fora desta página', 'itens ficaram fora desta página')
    const frase =
      fora === 0
        ? contar(emParte, 'item aparece só em parte', 'itens aparecem só em parte')
        : emParte === 0
          ? ficou
          : `${ficou} e ${contar(emParte, 'aparece só em parte', 'aparecem só em parte')}`
    return `${frase}. O texto completo traz tudo.`
  },
  assinatura: 'Registro da família',
})
