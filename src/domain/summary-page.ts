import { quebrarEmLinhas } from './lines'
import type { ItemDoResumo, Resumo, SecaoDoResumo, SecaoDoResumoId } from './summary'

/**
 * As medidas da folha A4, em pontos. A prévia e o PDF usam estes valores e não quebram as linhas de
 * novo: é o que garante uma página só, com o mesmo conteúdo nos dois.
 */
export const FOLHA = {
  largura: 595,
  altura: 842,
  margem: 40,
  /** O título, até duas linhas de subtítulo e o respiro até a primeira seção. */
  cabecalho: 72,
  /** A altura da linha do título da folha e a do título de cada seção. */
  linhaDoTitulo: 28,
  linhaDaSecao: 18,
  tituloDaSecao: 24,
  linha: 15,
  entreSecoes: 12,
  /** O espaço do marcador antes de cada item. */
  recuo: 12,
  /** O respiro, a linha do aviso e a da assinatura. */
  rodape: 40,
  letra: { titulo: 20, subtitulo: 11, secao: 13, corpo: 11, rodape: 9.5 },
} as const

/** Vem antes da primeira linha de cada item. */
export const MARCADOR = '•'

/** Quando não cabe tudo, um texto começa com até 3 linhas. Os outros limites só servem a muitas metas em aberto. */
const LIMITES_DE_LINHAS = [3, 2, 1]

const LARGURA_UTIL = FOLHA.largura - 2 * FOLHA.margem
const LARGURA_DO_ITEM = (LARGURA_UTIL - FOLHA.recuo) / FOLHA.letra.corpo

export type ItemDaPagina = {
  id: string
  linhas: string[]
  pergunta: string[]
  /** O texto foi cortado, e a última linha termina em reticências. */
  emParte: boolean
}

export type SecaoDaPagina = {
  id: SecaoDoResumoId
  titulo: string
  itens: ItemDaPagina[]
  /** Só tem linhas quando a seção não tem itens. */
  vazio: string[]
  /** Quantos itens desta seção ficaram fora da página. */
  fora: number
  /** O texto que diz isso no fim da seção. */
  mais: string | null
}

export type PaginaDoResumo = {
  titulo: string
  subtitulo: string[]
  secoes: SecaoDaPagina[]
  /** Quantos itens ficaram fora, somando as seções. */
  fora: number
  /** Quantos itens aparecem só em parte. */
  emParte: number
  /** Nulo quando a página traz o resumo inteiro. */
  aviso: string | null
  assinatura: string
}

export type TextosDaPagina = {
  mais: (fora: number) => string
  aviso: (fora: number, emParte: number) => string
}

const linhasDoItem = ({ linhas, pergunta }: ItemDaPagina) => linhas.length + pergunta.length
const soma = (numeros: readonly number[]) => numeros.reduce((total, n) => total + n, 0)

function prepararItem({ id, texto, pergunta }: ItemDoResumo, limite: number): ItemDaPagina {
  const { linhas, cortado } = quebrarEmLinhas(texto, LARGURA_DO_ITEM, limite)
  return {
    id,
    linhas,
    pergunta: pergunta === null ? [] : quebrarEmLinhas(pergunta, LARGURA_DO_ITEM).linhas,
    emParte: cortado,
  }
}

type Escolha = {
  secao: SecaoDoResumo
  vazio: string[]
  itens: ItemDaPagina[]
  /** O próximo item não coube. Nenhum outro da seção entra, para não pular itens no meio. */
  cheia: boolean
}

/** A linha que diz quantos ficaram fora também ocupa espaço. */
const linhasDaSecao = ({ secao, vazio, itens }: Escolha) =>
  vazio.length + soma(itens.map(linhasDoItem)) + (itens.length < secao.itens.length ? 1 : 0)

const comecar = (secoes: readonly SecaoDoResumo[]): Escolha[] =>
  secoes.map((secao) => ({
    secao,
    vazio: secao.itens.length > 0 ? [] : quebrarEmLinhas(secao.vazio, LARGURA_DO_ITEM).linhas,
    itens: [],
    cheia: false,
  }))

/** Tudo, sem cortar nenhum texto. Nulo se não couber. */
function inteiro(secoes: readonly SecaoDoResumo[], espaco: number): Escolha[] | null {
  const escolhas = comecar(secoes)
  let linhas = soma(escolhas.map(({ vazio }) => vazio.length))
  for (const escolha of escolhas)
    for (const item of escolha.secao.itens) {
      // Para na primeira linha a mais, sem quebrar centenas de textos longos à toa.
      const pronto = prepararItem(item, espaco + 1)
      linhas += linhasDoItem(pronto)
      if (linhas > espaco) return null
      escolha.itens.push(pronto)
    }
  return escolhas
}

/**
 * Escolhe o que entra. Cada seção mantém a ordem e mostra ao menos quantos itens tem. Primeiro entram um
 * exemplo do que funcionou, a contagem dos dias e as metas em aberto. Depois, um item de cada seção por
 * vez, até a página encher.
 */
function selecionar(secoes: readonly SecaoDoResumo[], espaco: number, limite: number): Escolha[] {
  const escolhas = comecar(secoes)
  let linhas = soma(escolhas.map(linhasDaSecao))

  const acrescentar = (escolha: Escolha): boolean => {
    const item = escolha.secao.itens[escolha.itens.length]
    if (escolha.cheia || !item) return false
    const antes = linhasDaSecao(escolha)
    escolha.itens.push(prepararItem(item, limite))
    const depois = linhas - antes + linhasDaSecao(escolha)
    if (depois > espaco) {
      escolha.itens.pop()
      escolha.cheia = true
      return false
    }
    linhas = depois
    return true
  }

  for (const escolha of escolhas) {
    const { id, itens } = escolha.secao
    const primeiros = id === 'funcionou' ? 1 : itens.filter(({ prioritario }) => prioritario).length
    for (let i = 0; i < primeiros; i++) acrescentar(escolha)
  }
  let entrou = true
  while (entrou) entrou = escolhas.map(acrescentar).some(Boolean)
  return escolhas
}

const faltaPrioritario = ({ secao, itens }: Escolha) =>
  secao.itens.slice(itens.length).some(({ prioritario }) => prioritario)

/** Devolve as linhas que sobraram aos textos cortados, uma por vez para cada, na ordem da página. */
function aproveitarSobra(escolhas: readonly Escolha[], espaco: number): void {
  let sobra = espaco - soma(escolhas.map(linhasDaSecao))
  let cresceu = true
  while (sobra > 0 && cresceu) {
    cresceu = false
    for (const { secao, itens } of escolhas)
      for (const [i, item] of itens.entries()) {
        if (sobra === 0) return
        if (!item.emParte) continue
        itens[i] = prepararItem(secao.itens[i]!, item.linhas.length + 1)
        sobra--
        cresceu = true
      }
  }
}

function escolherItens(secoes: readonly SecaoDoResumo[], espaco: number): Escolha[] {
  let escolhas = inteiro(secoes, espaco)
  if (escolhas) return escolhas
  for (const limite of LIMITES_DE_LINHAS) {
    escolhas = selecionar(secoes, espaco, limite)
    if (!escolhas.some(faltaPrioritario)) break
  }
  aproveitarSobra(escolhas!, espaco)
  return escolhas!
}

/**
 * A página que a prévia mostra e o PDF imprime. O mesmo resumo dá sempre a mesma página, em qualquer
 * aparelho, porque a conta não mede a letra na tela.
 */
export function paginarResumo(resumo: Resumo, textos: TextosDaPagina): PaginaDoResumo {
  const altura = FOLHA.altura - 2 * FOLHA.margem - FOLHA.cabecalho - FOLHA.rodape
  const espaco = Math.floor(
    (altura - resumo.secoes.length * (FOLHA.tituloDaSecao + FOLHA.entreSecoes)) / FOLHA.linha,
  )

  const secoes = escolherItens(resumo.secoes, espaco).map(
    ({ secao, vazio, itens }): SecaoDaPagina => {
      const fora = secao.itens.length - itens.length
      const mais = fora > 0 ? textos.mais(fora) : null
      return { id: secao.id, titulo: secao.titulo, itens, vazio, fora, mais }
    },
  )
  const fora = soma(secoes.map((secao) => secao.fora))
  const emParte = secoes.flatMap(({ itens }) => itens).filter((item) => item.emParte).length

  return {
    titulo: resumo.titulo,
    subtitulo: quebrarEmLinhas(resumo.subtitulo, LARGURA_UTIL / FOLHA.letra.subtitulo, 2).linhas,
    secoes,
    fora,
    emParte,
    aviso: fora + emParte > 0 ? textos.aviso(fora, emParte) : null,
    assinatura: resumo.assinatura,
  }
}

/** Quanto da folha a página ocupa, com as margens. Nunca passa de `FOLHA.altura`. */
export function alturaDaPagina({ secoes }: PaginaDoResumo): number {
  const linhas = soma(
    secoes.map(
      ({ itens, vazio, mais }) => soma(itens.map(linhasDoItem)) + vazio.length + (mais ? 1 : 0),
    ),
  )
  return (
    2 * FOLHA.margem +
    FOLHA.cabecalho +
    FOLHA.rodape +
    secoes.length * (FOLHA.tituloDaSecao + FOLHA.entreSecoes) +
    linhas * FOLHA.linha
  )
}
