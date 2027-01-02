import { InvalidDataError } from './invalid-data'

/** Um texto só com espaços conta como não informado. */
export function textOrNull(text: string | null | undefined): string | null {
  return text?.trim() || null
}

export function requiredText(text: string, field: string): string {
  const clean = textOrNull(text)
  if (clean === null) throw new InvalidDataError(field)
  return clean
}

/** O começo de um texto longo, sem partir a última palavra. */
export function excerpt(text: string, max: number): string {
  const letters = [...text]
  if (letters.length <= max) return text
  const start = letters.slice(0, max).join('')
  const lastSpace = start.search(/\s\S*$/)
  return `${(lastSpace > 0 ? start.slice(0, lastSpace) : start).trimEnd()}…`
}
