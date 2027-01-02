import { expect, it } from 'vitest'

import { PAGE, paginateSummary, type SummaryPage } from '@/domain/summary-page'
import type { SummaryItem, Summary } from '@/domain/summary'
import { pageHtml } from './pageHtml'

const item = (id: string, text: string, question: string | null = null): SummaryItem => ({
  id,
  text,
  facts: text,
  question,
  priority: false,
})
const summary = (items: SummaryItem[], others: Partial<Summary> = {}): Summary => ({
  title: 'Reunião escolar · PEI',
  subtitle: 'Léo · 8º ano',
  sections: [
    { id: 'worked', title: 'O que funcionou', items, empty: 'Ainda não há exemplos.' },
    { id: 'incidents', title: 'Incidentes', items: [], empty: 'Nenhum incidente.' },
  ],
  signature: 'Registro da família',
  ...others,
})
const paginate = (data: Summary) =>
  paginateSummary(data, {
    more: (n) => `Mais ${n} no texto completo.`,
    notice: (omitted) => `${omitted} itens ficaram fora.`,
  })

const linesOf = (page: SummaryPage) => [
  page.title,
  ...page.subtitle,
  ...page.sections.flatMap(({ title, empty, items, more }) => [
    title,
    ...empty,
    ...items.flatMap(({ lines, question }) => ['•', ...lines, ...question]),
    ...(more ? [more] : []),
  ]),
  ...(page.notice ? [page.notice] : []),
  page.signature,
]
const drawn = (html: string) =>
  [
    ...html.matchAll(/<text x="([\d.]+)" y="([\d.]+)" font-size="([\d.]+)"[^>]*>([^<]*)<\/text>/g),
  ].map(([, x, y, size, text]) => ({
    x: Number(x),
    y: Number(y),
    size: Number(size),
    text,
  }))

it('draws every line of the page, in order, once each', () => {
  const page = paginate(summary([item('a', 'O roteiro ajudou.', 'Como vamos saber?')]))
  expect(drawn(pageHtml(page)).map(({ text }) => text)).toEqual(linesOf(page))
})

it('with too many entries, everything stays inside one page, with no line on top of another', () => {
  const items = Array.from({ length: 300 }, (_, i) =>
    item(`${i}`, `${i} ${'Texto longo. '.repeat(40)}`),
  )
  const page = paginate(summary(items))
  const html = pageHtml(page)
  const lines = drawn(html)
  expect(lines.map(({ text }) => text)).toEqual(linesOf(page))
  expect(lines.length).toBeGreaterThan(40)

  // Shorter than A4 at the same width: rounding by the system does not create another page.
  const [, width, height] = /viewBox="0 0 (\d+) (\d+)"/.exec(html)!.map(Number)
  expect(width).toBe(PAGE.width)
  expect(height).toBeLessThan(PAGE.height)
  for (const { y } of lines) expect(y).toBeLessThanOrEqual(PAGE.height - PAGE.margin)

  const withoutBullet = lines.filter(({ text }) => text !== '•')
  for (const [i, { y, size }] of withoutBullet.entries())
    if (i > 0) expect(y - withoutBullet[i - 1]!.y).toBeGreaterThanOrEqual(size)
})

it('the text of the family never becomes code', () => {
  const attack = `</text></svg><script>fetch("//x.y")</script><img src=x onerror='a()'>&lt;b&gt;`
  const page = paginate(
    summary([item('a', attack, attack)], {
      title: attack,
      subtitle: attack,
      signature: attack,
      sections: [
        { id: 'worked', title: attack, items: [item('b', attack, attack)], empty: attack },
        { id: 'incidents', title: attack, items: [], empty: attack },
      ],
    }),
  )
  const html = pageHtml(page)
  expect(html).not.toMatch(/<(script|img|b)\b/i)
  // The only tags are the ones that the page always has.
  const tags = (text: string) =>
    new Set([...text.matchAll(/<\/?([a-z]+)/gi)].map(([, name]) => name))
  expect(tags(html)).toEqual(tags(pageHtml(paginate(summary([])))))
  expect(html.match(/<\/svg>/g)).toHaveLength(1)

  const parsed = (text: string) =>
    text
      .replaceAll('&lt;', '<')
      .replaceAll('&gt;', '>')
      .replaceAll('&quot;', '"')
      .replaceAll('&#39;', "'")
      .replaceAll('&amp;', '&')
  expect(drawn(html).map(({ text }) => parsed(text!))).toEqual(linesOf(page))
})

it('fetches nothing from outside the file and blocks scripts', () => {
  const html = pageHtml(paginate(summary([])))
  expect(html).not.toMatch(/https?:|<(script|link|img|iframe)\b|@import/i)
  const links = [...html.matchAll(/url\((.{0,28})/g)].map(([, start]) => start)
  expect(links).toEqual(Array(2).fill('data:font/woff2;base64,d09GM'))
  expect(html).toContain("default-src 'none'")
})
