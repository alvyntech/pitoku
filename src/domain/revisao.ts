import { inicioDaSemana, somarDias, type Data } from './data'
import { apoiosDaRevisao, type Apoio, type Resposta, type RevisaoSemanal } from './plano'

/** Um apoio em uma semana. A resposta é nula enquanto a família não responde. */
export type ItemDaRevisao = { apoio: Apoio; resposta: Resposta | null }

export type SemanaDoHistorico = {
  /** A segunda-feira da semana. */
  semana: Data
  /** Só os apoios com resposta. Vazio quando a semana inteira ficou sem nenhuma. */
  itens: { apoio: Apoio; resposta: Resposta }[]
}

/** O domingo que fecha a semana deste dia. */
export const fimDaSemana = (dia: Data): Data => somarDias(inicioDaSemana(dia), 6)

/** O que a revisão da semana de um dia mostra, na ordem dos apoios no plano. */
export function revisaoDaSemana(
  apoios: readonly Apoio[],
  revisoes: readonly RevisaoSemanal[],
  dia: Data,
): ItemDaRevisao[] {
  const semana = inicioDaSemana(dia)
  const respostas = new Map(
    revisoes
      .filter((revisao) => revisao.semana === semana)
      .map(({ apoioId, resposta }) => [apoioId, resposta]),
  )
  return apoiosDaRevisao(apoios, revisoes, dia).map((apoio) => ({
    apoio,
    resposta: respostas.get(apoio.id) ?? null,
  }))
}

/**
 * As semanas antes da atual, da mais recente até a primeira com resposta. As que ficaram sem resposta
 * no meio também entram. Um apoio sem resposta não aparece na semana: ele pode ter sido criado depois
 * dela. Só organiza o que a família marcou: não soma nem compara (ADR 0003).
 */
export function historicoDasSemanas(
  apoios: readonly Apoio[],
  revisoes: readonly RevisaoSemanal[],
  hoje: Data,
): SemanaDoHistorico[] {
  const primeira = revisoes.map(({ semana }) => semana).sort()[0]
  if (!primeira) return []

  const historico: SemanaDoHistorico[] = []
  for (
    let semana = somarDias(inicioDaSemana(hoje), -7);
    semana >= primeira;
    semana = somarDias(semana, -7)
  ) {
    const itens = revisaoDaSemana(apoios, revisoes, semana).flatMap(({ apoio, resposta }) =>
      resposta === null ? [] : [{ apoio, resposta }],
    )
    historico.push({ semana, itens })
  }
  return historico
}

/** As revisões depois de uma resposta. Nula, tira a que havia. */
export function comResposta(
  revisoes: readonly RevisaoSemanal[],
  apoioId: string,
  semana: Data,
  resposta: Resposta | null,
): RevisaoSemanal[] {
  const outras = revisoes.filter((r) => r.apoioId !== apoioId || r.semana !== semana)
  return resposta === null ? outras : [...outras, { apoioId, semana, resposta }]
}
