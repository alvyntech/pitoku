import { readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { LOCALIDADES } from '@/localidades'
import { LANGUAGES } from '.'

/** Cada chave com o tipo do valor, como “inicio.titulo: string”. */
function keys(value: object, prefix = ''): string[] {
  return Object.entries(value).flatMap(([key, child]) =>
    typeof child === 'object' && child !== null
      ? keys(child, `${prefix}${key}.`)
      : [`${prefix}${key}: ${typeof child}`],
  )
}

function withoutText(value: object, prefix = ''): string[] {
  return Object.entries(value).flatMap(([key, child]) => {
    const path = prefix + key
    if (typeof child === 'function') return []
    if (typeof child === 'object' && child !== null) return withoutText(child, `${path}.`)
    return typeof child === 'string' && child.trim() ? [] : [path]
  })
}

const cases = Object.entries(LANGUAGES).flatMap(([language, create]) =>
  LOCALIDADES.map((region) => ({ language, create, region, place: region.place })),
)

describe.each(cases)('$language with the terms of $place', ({ create, region }) => {
  const texts = create(region.terms)

  it('has the same keys as Portuguese', () => {
    const base = LANGUAGES['pt-BR'](region.terms)
    expect(keys(texts).sort()).toEqual(keys(base).sort())
  })

  it('has no empty text', () => {
    expect(withoutText(texts)).toEqual([])
  })
})

it.each(Object.entries(LANGUAGES))('%s uses every file in the folder', (language, create) => {
  const folder = fileURLToPath(new URL(language, import.meta.url))
  const files = readdirSync(folder)
    .filter((name) => name !== 'index.ts')
    .map((name) => name.replace(/\.ts$/, ''))
  expect(Object.keys(create(LOCALIDADES[0]!.terms)).sort()).toEqual(files.sort())
})

it('the check reports a missing key and an empty text', () => {
  expect(keys({ today: { title: 'Hoje' } })).not.toEqual(keys({ today: {} }))
  expect(withoutText({ today: { title: ' ', help: undefined, days: () => '' } })).toEqual([
    'today.title',
    'today.help',
  ])
})
