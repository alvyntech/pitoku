import type { Data } from './data'
import { escreverHoras, pede, registroDoRascunho, type Rascunho } from './rascunho'
import type { DadosDoRegistro } from './registro'

/** Um registro do diário enquanto a pessoa o corrige. Além do rascunho, tem o dia da resposta. */
export type Edicao = Rascunho & { respondidaEm: Data | null }

export const edicaoDoRegistro = (registro: DadosDoRegistro): Edicao => ({
  tipo: registro.tipo,
  data: registro.data,
  nota: registro.nota ?? '',
  papel: registro.papel,
  meio: registro.meio,
  horasFora: escreverHoras(registro.horasFora),
  aguardandoResposta: registro.aguardandoResposta,
  apoioId: registro.apoioId,
  respondidaEm: registro.respondidaEm,
})

/** Vai com todos os campos, também os que ficaram em branco: limpar um campo é uma mudança. */
export const dadosDaEdicao = (edicao: Edicao): Partial<DadosDoRegistro> => ({
  ...registroDoRascunho(edicao),
  respondidaEm: edicao.aguardandoResposta ? null : edicao.respondidaEm,
})

export const edicaoMudou = (antes: Edicao, depois: Edicao): boolean =>
  (Object.keys(antes) as (keyof Edicao)[]).some((campo) => antes[campo] !== depois[campo])

export type SituacaoDaResposta = 'nenhuma' | 'aguardando' | 'respondida'

export function situacaoDaResposta(edicao: Edicao): SituacaoDaResposta {
  if (edicao.aguardandoResposta) return 'aguardando'
  return edicao.respondidaEm === null ? 'nenhuma' : 'respondida'
}

/** Mudar a data da conversa pode deixar a resposta antes dela. Quem corrige é a pessoa, e não o app. */
export const respostaAntesDaConversa = (edicao: Edicao): boolean =>
  pede(edicao, 'aguardandoResposta') &&
  situacaoDaResposta(edicao) === 'respondida' &&
  edicao.respondidaEm! < edicao.data
