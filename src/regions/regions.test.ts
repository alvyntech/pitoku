import { describe, expect, it } from 'vitest'
import { LANGUAGES } from '@/locales'
import { DEFAULT_REGION, REGIONS } from '.'

function textsOf(value: unknown): string[] {
  if (typeof value === 'string') return [value]
  if (typeof value === 'function') return []
  return Object.values(value as object).flatMap(textsOf)
}

it('v1 offers only Brazil', () => {
  expect(REGIONS.map(({ code }) => code)).toEqual(['br'])
  expect(REGIONS).toContain(DEFAULT_REGION)
})

it('does not repeat a code', () => {
  const codes = REGIONS.map(({ code }) => code)
  expect(new Set(codes).size).toBe(codes.length)
})

describe.each(REGIONS)('$place', (region) => {
  it('has no empty text', () => {
    expect(textsOf(region).filter((text) => !text.trim())).toEqual([])
  })

  it('has the same grades as the default region, so that the saved grade stays valid', () => {
    expect(region.grades).toHaveLength(DEFAULT_REGION.grades.length)
  })

  const { terms, services, sources } = region.help

  it('explains each acronym that identifies the plan', () => {
    const { acronym, name } = region.terms.plan
    expect(terms).toContainEqual(expect.objectContaining({ acronym, name }))
    const explained = terms.map((term) => term.acronym)
    for (const part of region.terms.planLabel.split(' / ')) {
      expect(explained).toContain(part)
    }
  })

  it('lists every cited source, with none left over', () => {
    const cited = [...terms, ...services].map(({ source }) => source)
    expect(new Set(sources)).toEqual(new Set(cited))
    expect(sources).toHaveLength(new Set(cited).size)
  })

  it('opens only secure addresses', () => {
    for (const { site } of services) if (site) expect(new URL(site).protocol).toBe('https:')
  })

  // The texts explain. It is not the app that concludes whether something is right or wrong (ADR 0003).
  it('no help text accuses the school', () => {
    const { help } = LANGUAGES['pt-BR'](region.terms)
    const texts = [...textsOf(terms), ...textsOf(services), ...textsOf(help)]
    const accuses =
      /descumpr|ilega|irregular|infra[çt]|infring|(escola|direção) (não|deixou|violou)/i
    expect(texts.filter((text) => accuses.test(text))).toEqual([])
    expect('A escola não cumpriu a lei').toMatch(accuses)
  })

  it('cites the source with a secure address and a date', () => {
    expect(sources).not.toEqual([])
    for (const { url, readOn } of sources) {
      expect(new URL(url).protocol).toBe('https:')
      expect(new Date(readOn).toISOString().slice(0, 10)).toBe(readOn)
    }
  })
})
