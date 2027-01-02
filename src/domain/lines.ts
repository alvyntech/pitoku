// Breaks a text into lines without measuring the real letters, which exist only on the device. The width of
// each letter is a ceiling, checked against Inter in tests/summary.test.ts: a line may fall short, but
// never overflow.

/** Maximum width per letter, as fractions of the font size. */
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
/** Emoji, other alphabets and anything else that is not in the table. */
const MAX_OTHER_WIDTH = 1.4

const EMOJI_JOINER = '\u{200d}'
/** Separate accents and emoji selectors take up no space. */
const zeroWidth = (letter: string) => letter === EMOJI_JOINER || /^\p{M}$/u.test(letter)

function maxLetterWidth(letter: string): number {
  const known = MAX_LETTER_WIDTH.get(letter)
  if (known !== undefined) return known
  if (zeroWidth(letter)) return 0
  // “ã” becomes “a” and a tilde.
  const [baseLetter = letter] = letter.normalize('NFD')
  return MAX_LETTER_WIDTH.get(baseLetter) ?? MAX_OTHER_WIDTH
}

/** The most this text takes up on one line, for a font size of 1. */
export function maxTextWidth(text: string): number {
  let sum = 0
  for (const letter of text) sum += maxLetterWidth(letter)
  return sum
}

/** The text on a single line, without line breaks or repeated spaces. */
export const toSingleLine = (text: string): string => text.replace(/\s+/g, ' ').trim()

export type WrappedText = {
  lines: string[]
  /** The text did not fit in the maximum number of lines, and the last one ends with an ellipsis. */
  truncated: boolean
}

/** `width` is in multiples of the font size. A word longer than the line is split. */
export function wrapLines(text: string, width: number, max = Infinity): WrappedText {
  const letters = [...toSingleLine(text)]
  const lines: string[] = []
  let start = 0

  while (start < letters.length) {
    let end = start
    let lastSpace = -1
    for (let sum = 0; end < letters.length; end++) {
      sum += maxLetterWidth(letters[end]!)
      // One letter per line is the minimum, so that the loop always moves forward.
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

/** Goes back to a point that does not separate an accent from its letter or the pieces of an emoji. */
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
