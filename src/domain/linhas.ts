// Quebra um texto em linhas sem medir a letra de verdade, que só existe no aparelho. A largura de cada
// letra é um teto, conferido com a Inter em tests/resumo.test.ts: a linha pode sobrar, mas não passar.

/** Largura máxima por letra, em frações do tamanho da fonte. */
const TETOS: readonly [number, string][] = [
  [0.3, " .,:!'·‘’Iijl"],
  [0.35, ';`t|'],
  [0.45, '()[]/\\fr“”{}'],
  [0.56, '1"-–ºª_^?*ksx'],
  [0.6, '57•FJLacehnouvyz'],
  [0.7, '0234689&#$EPSTZbdgpq+=<>~ABKVXY€'],
  [0.8, 'CDGHNOQRU'],
  [0.9, 'mw'],
  [1, 'M'],
  [1.05, '…—%@W'],
]
const TETO_DA_LETRA = new Map(
  TETOS.flatMap(([teto, letras]) => [...letras].map((letra) => [letra, teto] as const)),
)
/** Emoji, outros alfabetos e o que mais não está na tabela. */
const TETO_DO_RESTO = 1.4

const UNIAO_DE_EMOJIS = '\u{200d}'
/** Acentos separados e seletores de emoji não ocupam espaço. */
const semLargura = (letra: string) => letra === UNIAO_DE_EMOJIS || /^\p{M}$/u.test(letra)

function tetoDaLetra(letra: string): number {
  const conhecida = TETO_DA_LETRA.get(letra)
  if (conhecida !== undefined) return conhecida
  if (semLargura(letra)) return 0
  // “ã” vira “a” e um til.
  const [base = letra] = letra.normalize('NFD')
  return TETO_DA_LETRA.get(base) ?? TETO_DO_RESTO
}

/** O máximo que este texto ocupa em uma linha, para 1 de tamanho da fonte. */
export function larguraMaxima(texto: string): number {
  let soma = 0
  for (const letra of texto) soma += tetoDaLetra(letra)
  return soma
}

/** O texto em uma linha só, sem quebras nem espaços repetidos. */
export const emUmaLinha = (texto: string): string => texto.replace(/\s+/g, ' ').trim()

export type Quebra = {
  linhas: string[]
  /** O texto não coube no máximo de linhas, e a última termina em reticências. */
  cortado: boolean
}

/** `largura` vem em múltiplos do tamanho da fonte. Uma palavra maior que a linha é partida. */
export function quebrarEmLinhas(texto: string, largura: number, maximo = Infinity): Quebra {
  const letras = [...emUmaLinha(texto)]
  const linhas: string[] = []
  let inicio = 0

  while (inicio < letras.length) {
    let fim = inicio
    let ultimoEspaco = -1
    for (let soma = 0; fim < letras.length; fim++) {
      soma += tetoDaLetra(letras[fim]!)
      // Uma letra por linha é o mínimo, para a conta sempre andar.
      if (soma > largura && fim > inicio) break
      if (letras[fim] === ' ') ultimoEspaco = fim
    }
    if (fim < letras.length && letras[fim] !== ' ')
      fim = ultimoEspaco > inicio ? ultimoEspaco : semPartirLetra(letras, inicio, fim)
    if (linhas.length + 1 >= maximo && fim < letras.length) {
      linhas.push(comReticencias(letras.slice(inicio, fim), largura))
      return { linhas, cortado: true }
    }
    linhas.push(letras.slice(inicio, fim).join(''))
    inicio = letras[fim] === ' ' ? fim + 1 : fim
  }
  return { linhas, cortado: false }
}

/** Volta até um ponto que não separa um acento da letra nem os pedaços de um emoji. */
function semPartirLetra(letras: readonly string[], inicio: number, fim: number): number {
  let corte = fim
  while (corte > inicio && (semLargura(letras[corte]!) || letras[corte - 1] === UNIAO_DE_EMOJIS))
    corte--
  return corte > inicio ? corte : fim
}

function comReticencias(letras: readonly string[], largura: number): string {
  const disponivel = largura - larguraMaxima('…')
  let fim = letras.length
  while (fim > 0 && larguraMaxima(letras.slice(0, fim).join('')) > disponivel) fim--
  if (fim < letras.length && letras[fim] !== ' ') {
    const espaco = letras.lastIndexOf(' ', fim)
    fim = espaco > 0 ? espaco : semPartirLetra(letras, 0, fim)
  }
  return `${letras.slice(0, fim).join('').trimEnd()}…`
}
