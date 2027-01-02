// Quebra um texto em linhas sem medir a letra de verdade, que só existe no aparelho. A largura de cada
// letra é um teto, conferido com a Inter em tests/summary.test.ts: a linha pode sobrar, mas não passar.

/** Largura máxima por letra, em frações do tamanho da fonte. */
const MAX_WIDTHS: readonly [number, string][] = [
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
const MAX_LETTER_WIDTH = new Map(
  MAX_WIDTHS.flatMap(([max, letters]) => [...letters].map((letter) => [letter, max] as const)),
)
/** Emoji, outros alfabetos e o que mais não está na tabela. */
const MAX_OTHER_WIDTH = 1.4

const EMOJI_JOINER = '\u{200d}'
/** Acentos separados e seletores de emoji não ocupam espaço. */
const zeroWidth = (letter: string) => letter === EMOJI_JOINER || /^\p{M}$/u.test(letter)

function maxLetterWidth(letter: string): number {
  const known = MAX_LETTER_WIDTH.get(letter)
  if (known !== undefined) return known
  if (zeroWidth(letter)) return 0
  // “ã” vira “a” e um til.
  const [baseLetter = letter] = letter.normalize('NFD')
  return MAX_LETTER_WIDTH.get(baseLetter) ?? MAX_OTHER_WIDTH
}

/** O máximo que este texto ocupa em uma linha, para 1 de tamanho da fonte. */
export function maxTextWidth(text: string): number {
  let sum = 0
  for (const letter of text) sum += maxLetterWidth(letter)
  return sum
}

/** O texto em uma linha só, sem quebras nem espaços repetidos. */
export const toSingleLine = (text: string): string => text.replace(/\s+/g, ' ').trim()

export type WrappedText = {
  lines: string[]
  /** O texto não coube no máximo de linhas, e a última termina em reticências. */
  truncated: boolean
}

/** `width` vem em múltiplos do tamanho da fonte. Uma palavra maior que a linha é partida. */
export function wrapLines(text: string, width: number, max = Infinity): WrappedText {
  const letters = [...toSingleLine(text)]
  const lines: string[] = []
  let start = 0

  while (start < letters.length) {
    let end = start
    let lastSpace = -1
    for (let sum = 0; end < letters.length; end++) {
      sum += maxLetterWidth(letters[end]!)
      // Uma letra por linha é o mínimo, para a conta sempre andar.
      if (sum > width && end > start) break
      if (letters[end] === ' ') lastSpace = end
    }
    if (end < letters.length && letters[end] !== ' ')
      end = lastSpace > start ? lastSpace : atLetterBoundary(letters, start, end)
    if (lines.length + 1 >= max && end < letters.length) {
      lines.push(withEllipsis(letters.slice(start, end), width))
      return { lines, truncated: true }
    }
    lines.push(letters.slice(start, end).join(''))
    start = letters[end] === ' ' ? end + 1 : end
  }
  return { lines, truncated: false }
}

/** Volta até um ponto que não separa um acento da letra nem os pedaços de um emoji. */
function atLetterBoundary(letters: readonly string[], start: number, end: number): number {
  let cut = end
  while (cut > start && (zeroWidth(letters[cut]!) || letters[cut - 1] === EMOJI_JOINER)) cut--
  return cut > start ? cut : end
}

function withEllipsis(letters: readonly string[], width: number): string {
  const available = width - maxTextWidth('…')
  let end = letters.length
  while (end > 0 && maxTextWidth(letters.slice(0, end).join('')) > available) end--
  if (end < letters.length && letters[end] !== ' ') {
    const space = letters.lastIndexOf(' ', end)
    end = space > 0 ? space : atLetterBoundary(letters, 0, end)
  }
  return `${letters.slice(0, end).join('').trimEnd()}…`
}
