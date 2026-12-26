import { inicioDaSemana, type Data } from './data'
import { textoObrigatorio, textoOuNulo } from './texto'

export type DadosDaMeta = {
  texto: string
  /** Como perceber que a meta foi alcançada. Nulo deixa a meta em aberto. */
  criterio: string | null
}

export type Meta = DadosDaMeta & { id: string; perfilId: string; arquivada: boolean }

export type DadosDoApoio = { texto: string }

export type Apoio = DadosDoApoio & { id: string; perfilId: string; arquivado: boolean }

export const RESPOSTAS = ['sim', 'parte', 'nao', 'nao_sei'] as const
export type Resposta = (typeof RESPOSTAS)[number]

/** A resposta sobre um apoio em uma semana. Semana sem resposta não tem revisão. */
export type RevisaoSemanal = {
  apoioId: string
  /** A segunda-feira da semana. */
  semana: Data
  resposta: Resposta
}

export function prepararMeta({
  texto,
  criterio,
}: Pick<DadosDaMeta, 'texto'> & Partial<DadosDaMeta>): DadosDaMeta {
  return { texto: textoObrigatorio(texto, 'texto'), criterio: textoOuNulo(criterio) }
}

export function prepararApoio({ texto }: DadosDoApoio): DadosDoApoio {
  return { texto: textoObrigatorio(texto, 'texto') }
}

/**
 * Os apoios que a revisão da semana de um dia mostra: os ativos e os arquivados que já têm resposta nela.
 * Por isso um apoio arquivado sai das próximas revisões e continua nas que a família respondeu.
 */
export function apoiosDaRevisao(
  apoios: readonly Apoio[],
  revisoes: readonly RevisaoSemanal[],
  dia: Data,
): Apoio[] {
  const semana = inicioDaSemana(dia)
  const respondidos = new Set(
    revisoes.filter((revisao) => revisao.semana === semana).map(({ apoioId }) => apoioId),
  )
  return apoios.filter(({ id, arquivado }) => !arquivado || respondidos.has(id))
}

export function metaEmAberto({ criterio }: Pick<Meta, 'criterio'>): boolean {
  return criterio === null
}

/**
 * A pergunta que a família leva à escola sobre uma meta em aberto, ou nulo. O texto vem pronto e é o
 * mesmo para toda meta: o app não avalia o que está escrito nela (ADR 0003).
 */
export function perguntaDaMeta(
  meta: Pick<Meta, 'criterio' | 'arquivada'>,
  pergunta: string,
): string | null {
  return !meta.arquivada && metaEmAberto(meta) ? pergunta : null
}
