import { conferirData, dataDe, type Data } from './data'
import { DadosInvalidos } from './dados-invalidos'
import { emUmaLinha } from './linhas'
import {
  metaEmAberto,
  perguntaDaMeta,
  RESPOSTAS,
  type Apoio,
  type Meta,
  type Resposta,
  type RevisaoSemanal,
} from './plano'
import type { Meio, Papel, Registro, TipoDeRegistro } from './registro'
import { fimDaSemana } from './revisao'

// O resumo é montado uma vez, em `montarResumo`. O texto completo sai dele por `textoDoResumo`. A
// prévia e o PDF saem da mesma página, por `paginarResumo`. Aqui só se organiza e se conta o que a
// família escreveu, sem comparar, classificar nem concluir (ADR 0003).

/** A ordem do documento. “O que funcionou” abre sempre e não pode ser desligada. */
export const SECOES_DO_RESUMO = [
  'funcionou',
  'dias',
  'incidentes',
  'conversas',
  'apoios',
  'metas',
] as const
export type SecaoDoResumoId = (typeof SECOES_DO_RESUMO)[number]
export type SecaoOpcional = Exclude<SecaoDoResumoId, 'funcionou'>

export type OpcoesDoResumo = {
  /** Os dois dias entram no período. */
  inicio: Data
  fim: Data
  /** As que a família deixou ligadas, em qualquer ordem. Sem a lista, entram todas. */
  secoes?: readonly SecaoOpcional[]
}

export type DadosDoResumo = {
  apelido: string
  /** O nome do ano na localidade, como “8º ano”. */
  anoEscolar: string
  registros: readonly Registro[]
  /** Com os arquivados: um apoio que saiu do plano ainda dá nome a um registro. */
  apoios: readonly Apoio[]
  metas: readonly Meta[]
  revisoes: readonly RevisaoSemanal[]
}

export type ItemDoResumo = {
  /** O id do registro, do apoio ou da meta. A linha das contagens usa `contagem`. */
  id: string
  texto: string
  /**
   * O que a linha diz, sem depender de como o período mostra as datas. Um total do período leva junto as
   * datas dele: a mesma contagem em outro período é outro fato. Se mudar, uma edição feita antes fala de
   * outros fatos (veja `ajustes-do-resumo.ts`).
   */
  fatos: string
  /** A pergunta de uma meta em aberto. Fica em linha própria e nunca é cortada. */
  pergunta: string | null
  /** Entra na página antes dos outros quando não cabe tudo. */
  prioritario: boolean
}

export type SecaoDoResumo = {
  id: SecaoDoResumoId
  titulo: string
  itens: ItemDoResumo[]
  /** O que a seção mostra quando não tem itens. */
  vazio: string
}

export type Resumo = {
  titulo: string
  subtitulo: string
  secoes: SecaoDoResumo[]
  assinatura: string
}

/** O que o resumo usa dos textos da interface. `useTextos()` já tem este formato. */
export type TextosDoResumo = {
  resumo: {
    titulo: string
    periodo: (inicio: Data, fim: Data) => string
    dia: (data: Data, comAno: boolean) => string
    secoes: Record<SecaoDoResumoId, { titulo: string; vazio: string }>
    diasCompletos: (n: number) => string
    diasEncurtados: (n: number) => string
    pedidosParaFicarEmCasa: (n: number) => string
    horasInformadas: (horas: number) => string
    horasFora: (horas: number) => string
    respondidaEm: (dia: string) => string
    respostaDoApoio: (resposta: string, semanas: number) => string
    apoioSemResposta: string
    assinatura: string
  }
  registro: {
    aguardando: string
    tipos: Record<TipoDeRegistro, { titulo: string }>
    papeis: Record<Papel, string>
    meios: Record<Meio, string>
  }
  semana: { respostas: Record<Resposta, string> }
  plano: { metas: { pergunta: string } }
}

const juntar = (partes: readonly (string | null | undefined | false)[]) =>
  partes.filter(Boolean).join(' · ')

const item = (id: string, texto: string, outros: Partial<ItemDoResumo> = {}): ItemDoResumo => ({
  id,
  texto: emUmaLinha(texto),
  fatos: emUmaLinha(texto),
  pergunta: null,
  prioritario: false,
  ...outros,
})

/** Uma linha que soma o período inteiro, como a contagem dos dias e as respostas de um apoio. */
const total = (
  id: string,
  texto: string,
  { inicio, fim }: Pick<OpcoesDoResumo, 'inicio' | 'fim'>,
  outros: Partial<ItemDoResumo> = {},
) => item(id, texto, { fatos: emUmaLinha(juntar([inicio, fim, texto])), ...outros })

const comparar = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0)
/** Do mais recente ao mais antigo, com um desempate que não depende da ordem de chegada. */
const maisRecente = (a: Registro, b: Registro) =>
  comparar(b.data, a.data) || comparar(b.criadoEm, a.criadoEm) || comparar(a.id, b.id)

export function montarResumo(
  dados: DadosDoResumo,
  { inicio, fim, secoes }: OpcoesDoResumo,
  textos: TextosDoResumo,
): Resumo {
  if (conferirData(inicio, 'inicio') > conferirData(fim, 'fim')) throw new DadosInvalidos('periodo')

  const { resumo } = textos
  const doPeriodo = dados.registros
    .filter(({ data }) => data >= inicio && data <= fim)
    .sort(maisRecente)
  const doTipo = (...tipos: TipoDeRegistro[]) =>
    doPeriodo.filter(({ tipo }) => tipos.includes(tipo))
  const linha = linhaDoRegistro(dados.apoios, inicio.slice(0, 4) !== fim.slice(0, 4), textos)

  const montar: Record<SecaoDoResumoId, () => ItemDoResumo[]> = {
    funcionou: () => doTipo('funcionou').map((registro) => linha(registro)),
    dias: () => {
      const contagem = contarDias(doPeriodo, resumo)
      return [
        ...(contagem ? [total('contagem', contagem, { inicio, fim }, { prioritario: true })] : []),
        // Um dia completo já está na contagem. Só entra na lista quando a família escreveu algo nele.
        ...doTipo('dia_completo', 'dia_encurtado', 'ficar_em_casa')
          .filter(({ tipo, nota }) => tipo !== 'dia_completo' || nota)
          .map((registro) => linha(registro, true)),
      ]
    },
    incidentes: () => doTipo('incidente').map((registro) => linha(registro)),
    conversas: () => {
      const conversas = doTipo('conversa')
      return [
        ...conversas.filter(({ aguardandoResposta }) => aguardandoResposta),
        ...conversas.filter(({ aguardandoResposta }) => !aguardandoResposta),
      ].map((registro) => linha(registro))
    },
    apoios: () => itensDosApoios(dados, inicio, fim, textos),
    metas: () => itensDasMetas(dados.metas, textos.plano.metas.pergunta),
  }

  return {
    titulo: resumo.titulo,
    subtitulo: emUmaLinha(juntar([dados.apelido, dados.anoEscolar, resumo.periodo(inicio, fim)])),
    secoes: SECOES_DO_RESUMO.filter(
      (id) => id === 'funcionou' || !secoes || secoes.includes(id),
    ).map((id) => ({ id, ...resumo.secoes[id], itens: montar[id]() })),
    assinatura: resumo.assinatura,
  }
}

function linhaDoRegistro(
  apoios: readonly Apoio[],
  comAno: boolean,
  { resumo, registro: textos }: TextosDoResumo,
) {
  const nomeDoApoio = new Map(apoios.map(({ id, texto }) => [id, texto]))

  const escrever = (registro: Registro, comTipo: boolean, comAno: boolean): string => {
    const { data, tipo, papel, meio, horasFora, respondidaEm, apoioId, nota } = registro
    // A resposta pode ser posterior ao período e cair em outro ano.
    const respostaComAno = comAno || respondidaEm?.slice(0, 4) !== data.slice(0, 4)
    const detalhes = juntar([
      meio && textos.meios[meio],
      papel && textos.papeis[papel],
      !!horasFora && resumo.horasFora(horasFora),
      apoioId !== null && nomeDoApoio.get(apoioId),
      nota,
    ])
    return juntar([
      // Vem antes do texto da família, para continuar na página quando ele é cortado.
      registro.aguardandoResposta && textos.aguardando,
      resumo.dia(data, comAno),
      (comTipo || !detalhes) && textos.tipos[tipo].titulo,
      respondidaEm && resumo.respondidaEm(resumo.dia(respondidaEm, respostaComAno)),
      detalhes,
    ])
  }

  return (registro: Registro, comTipo = false): ItemDoResumo =>
    item(registro.id, escrever(registro, comTipo, comAno), {
      fatos: emUmaLinha(escrever(registro, comTipo, true)),
    })
}

/** Um tipo sem registro não aparece como zero: pode só não ter sido anotado. */
function contarDias(registros: readonly Registro[], textos: TextosDoResumo['resumo']): string {
  const datas = (tipo: TipoDeRegistro) =>
    new Set(registros.filter((registro) => registro.tipo === tipo).map(({ data }) => data)).size
  const completos = datas('dia_completo')
  const encurtados = datas('dia_encurtado')
  const pedidos = registros.filter(({ tipo }) => tipo === 'ficar_em_casa').length
  const horas = registros.reduce((total, { horasFora }) => total + (horasFora ?? 0), 0)
  return juntar([
    completos > 0 && textos.diasCompletos(completos),
    encurtados > 0 && textos.diasEncurtados(encurtados),
    horas > 0 && textos.horasInformadas(Math.round(horas * 100) / 100),
    pedidos > 0 && textos.pedidosParaFicarEmCasa(pedidos),
  ])
}

/** Os apoios ativos e os arquivados que têm resposta em alguma semana que toca o período. */
function itensDosApoios(
  { apoios, revisoes }: DadosDoResumo,
  inicio: Data,
  fim: Data,
  { resumo, semana }: TextosDoResumo,
): ItemDoResumo[] {
  const doPeriodo = revisoes.filter(
    (revisao) => revisao.semana <= fim && fimDaSemana(revisao.semana) >= inicio,
  )
  return apoios.flatMap(({ id, texto, arquivado }) => {
    const respostas = doPeriodo.filter(({ apoioId }) => apoioId === id)
    if (arquivado && respostas.length === 0) return []
    const contagem = RESPOSTAS.flatMap((resposta) => {
      const semanas = respostas.filter((revisao) => revisao.resposta === resposta).length
      return semanas > 0 ? [resumo.respostaDoApoio(semana.respostas[resposta], semanas)] : []
    })
    const linha = juntar([texto, contagem.join(', ') || resumo.apoioSemResposta])
    return [total(id, linha, { inicio, fim })]
  })
}

/** As metas ativas de hoje, com as em aberto primeiro. Não dependem do período. */
function itensDasMetas(metas: readonly Meta[], pergunta: string): ItemDoResumo[] {
  const ativas = metas.filter(({ arquivada }) => !arquivada)
  return [
    ...ativas
      .filter(metaEmAberto)
      .map((meta) =>
        item(meta.id, meta.texto, { pergunta: perguntaDaMeta(meta, pergunta), prioritario: true }),
      ),
    ...ativas
      .filter((meta) => !metaEmAberto(meta))
      .map((meta) => item(meta.id, juntar([meta.texto, meta.criterio]))),
  ]
}

/** Só a data: o nome do arquivo fica à vista de quem recebe e não pode trazer o apelido. */
export const nomeDoPdf = (agora: Date): string => `resumo-da-reuniao-${dataDe(agora)}.pdf`

/** O texto completo, com tudo o que a página possa ter deixado de fora. */
export function textoDoResumo({ titulo, subtitulo, secoes, assinatura }: Resumo): string {
  return [
    titulo,
    subtitulo,
    '',
    ...secoes.flatMap((secao) => [
      secao.titulo,
      ...(secao.itens.length > 0
        ? secao.itens.flatMap(({ texto, pergunta }) => [
            `• ${texto}`,
            ...(pergunta === null ? [] : [`  ${pergunta}`]),
          ])
        : [secao.vazio]),
      '',
    ]),
    assinatura,
  ].join('\n')
}
