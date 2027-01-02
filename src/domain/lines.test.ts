import { describe, expect, it } from 'vitest'
import { toSingleLine, maxTextWidth, wrapLines } from './lines'

it('joins line breaks and repeated spaces', () => {
  expect(toSingleLine('  Saiu\n\n mais\t cedo ')).toBe('Saiu mais cedo')
})

describe('width', () => {
  it('counts an accented letter as the plain letter', () => {
    expect(maxTextWidth('ação')).toBe(maxTextWidth('acao'))
    expect(maxTextWidth('ação'.normalize('NFD'))).toBe(maxTextWidth('acao'))
  })

  it('reserves more space for emoji and other alphabets', () => {
    expect(maxTextWidth('ユ')).toBeGreaterThan(1)
    expect(maxTextWidth('🌱')).toBeGreaterThan(1)
  })
})

describe('wrapping', () => {
  const text = 'A pausa na biblioteca ajudou na volta para a sala.'

  it('splits between words and loses none', () => {
    const { lines, truncated } = wrapLines(text, 8)
    expect(lines.length).toBeGreaterThan(2)
    expect(lines.join(' ')).toBe(text)
    expect(lines.every((line) => maxTextWidth(line) <= 8)).toBe(true)
    expect(truncated).toBe(false)
  })

  it('ends in an ellipsis, within the width, when it goes over the maximum number of lines', () => {
    const { lines, truncated } = wrapLines(text, 8, 2)
    expect(lines).toHaveLength(2)
    expect(lines[1]).toMatch(/\S…$/)
    expect(text.startsWith(lines.join(' ').slice(0, -1))).toBe(true)
    expect(lines.every((line) => maxTextWidth(line) <= 8)).toBe(true)
    expect(truncated).toBe(true)
  })

  it('does not cut a text that just fits the maximum', () => {
    const { lines } = wrapLines(text, 8)
    expect(wrapLines(text, 8, lines.length)).toEqual({ lines, truncated: false })
  })

  it('breaks a word longer than the line', () => {
    const { lines } = wrapLines('a'.repeat(50), 6)
    expect(lines.join('')).toBe('a'.repeat(50))
    expect(lines.every((line) => maxTextWidth(line) <= 6)).toBe(true)
  })

  it('does not break an emoji or separate the accent from the letter', () => {
    const family = '👩\u{200d}👧'
    expect(wrapLines(family.repeat(3), 4).lines).toEqual([family, family, family])
    const accents = 'a\u{303}'.repeat(30)
    const { lines } = wrapLines(accents, 3)
    expect(lines.join('')).toBe(accents)
    expect(lines.every((line) => line.startsWith('a'))).toBe(true)
  })

  it('finishes even when not a single letter fits', () => {
    expect(wrapLines('oi', 0.1).lines).toEqual(['o', 'i'])
  })

  it('makes no line from an empty text', () => {
    expect(wrapLines('  ', 10)).toEqual({ lines: [], truncated: false })
  })
})
