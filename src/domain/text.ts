import { InvalidDataError } from './invalid-data'

/** A text with only spaces counts as not provided. */
export function textOrNull(text: string | null | undefined): string | null {
  return text?.trim() || null
}

export function requiredText(text: string, field: string): string {
  const clean = textOrNull(text)
  if (clean === null) throw new InvalidDataError(field)
  return clean
}

/** The start of a long text, without splitting the last word. */
export function excerpt(text: string, max: number): string {
  const letters = [...text]
  if (letters.length <= max) return text
  const start = letters.slice(0, max).join('')
  const lastSpace = start.search(/\s\S*$/)
  return `${(lastSpace > 0 ? start.slice(0, lastSpace) : start).trimEnd()}…`
}
