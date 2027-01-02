// The summary with the real texts and terms. The rules are tested next to them, in src/domain.
// The cases come from docs/prototype/testes/resumo.cjs.
import { describe, expect, it } from 'vitest'

import { addDays } from '@/domain/date'
import { pageHeight, PAGE, paginateSummary, type SummaryPage } from '@/domain/summary-page'
import { prepareEntry, ENTRY_TYPES, type NewEntry } from '@/domain/entry'
import { buildSummary, summaryText, type SummaryData } from '@/domain/summary'
import { LANGUAGES } from '@/locales'
import { REGIONS } from '@/regions'
import { widthInFont } from './helpers/measure'

const START = '2026-11-24'
const END = '2026-12-21'
const QUESTION = 'Como vamos saber que esta meta foi alcançada?'

const entry = (next: NewEntry, i: number) => ({
  id: `r${i}`,
  profileId: 'p1',
  createdAt: '2026-12-21T12:00:00.000Z',
  ...prepareEntry(next),
})

// The fictional diary from the prototype.
const example: Omit<SummaryData, 'grade'> = {
  nickname: 'Léo',
  entries: (
    [
      {
        type: 'worked',
        date: '2026-12-18',
        supportId: 'a0',
        note: 'Com o roteiro visual, começou a atividade por conta própria.',
      },
      {
        type: 'chat',
        date: '2026-12-17',
        role: 'teacher',
        channel: 'whatsapp',
        waiting: true,
        note: 'Perguntei sobre o tempo extra na próxima prova.',
      },
      { type: 'full_day', date: '2026-12-16' },
      {
        type: 'short_day',
        date: '2026-12-15',
        hoursOut: 2,
        role: 'coordinator',
        note: 'Saiu após o almoço a pedido da escola.',
      },
      { type: 'incident', date: '2026-12-10', note: 'O sinal tocou durante a leitura.' },
      { type: 'stay_home', date: '2026-12-09', role: 'principal', note: 'Sala em manutenção.' },
      { type: 'full_day', date: '2026-12-08' },
    ] satisfies NewEntry[]
  ).map(entry),
  goals: [
    { id: 'm0', text: 'Começar as atividades', criterion: 'Em 3 de 5 vezes.', archived: false },
    { id: 'm1', text: 'Participar das conversas em grupo', criterion: null, archived: false },
  ].map((goal) => ({ profileId: 'p1', ...goal })),
  supports: [
    { id: 'a0', text: 'Roteiro visual das atividades', archived: false },
    { id: 'a1', text: 'Tempo extra para as tarefas', archived: false },
  ].map((support) => ({ profileId: 'p1', ...support })),
  reviews: [
    { supportId: 'a0', week: '2026-12-14', answer: 'yes' },
    { supportId: 'a0', week: '2026-12-07', answer: 'partly' },
  ],
}

const empty = { ...example, entries: [], goals: [], supports: [], reviews: [] }

const overflow = (note: string): typeof example => ({
  ...example,
  entries: [
    ...example.entries,
    ...Array.from({ length: 380 }, (_, i) =>
      entry(
        {
          type: ENTRY_TYPES[i % ENTRY_TYPES.length]!,
          date: addDays(END, -(i % 28)),
          note: `${i} ${note}`,
        },
        100 + i,
      ),
    ),
  ],
})

const cases = Object.entries(LANGUAGES).flatMap(([language, create]) =>
  REGIONS.map((region) => ({ language, create, region, place: region.place })),
)

/** Each line of the page, with the space it has. */
function pageLines(page: SummaryPage) {
  const usable = PAGE.width - 2 * PAGE.margin
  const { fontSize, indent } = PAGE
  const line = (text: string, size: number, font = 'Inter 400', width = usable) => ({
    text,
    textWidth: widthInFont(font, text) * size,
    width,
  })
  return [
    line(page.title, fontSize.title, 'Inter 700'),
    ...page.subtitle.map((text) => line(text, fontSize.subtitle)),
    ...page.sections.flatMap((section) => [
      line(section.title, fontSize.section, 'Inter 700'),
      ...[
        ...section.empty,
        ...section.items.flatMap(({ lines, question }) => [...lines, ...question]),
        ...(section.more ? [section.more] : []),
      ].map((text) => line(text, fontSize.body, 'Inter 400', usable - indent)),
    ]),
    ...(page.notice ? [line(page.notice, fontSize.footer)] : []),
    line(page.signature, fontSize.footer),
  ]
}

describe.each(cases)('summary in $language with the terms of $place', ({ create, region }) => {
  const texts = create(region.terms)
  const build = (data: Omit<SummaryData, 'grade'>) =>
    buildSummary({ ...data, grade: region.grades[8]! }, { start: START, end: END }, texts)
  const paginate = (data: Omit<SummaryData, 'grade'>) => paginateSummary(build(data), texts.summary)

  it('opens with “O que funcionou”, fits whole and carries the question', () => {
    const page = paginate(example)
    expect(page.sections[0]!.title).toBe('O que funcionou')
    expect(page.notice).toBeNull()
    expect(page.title).toContain(region.terms.planLabel)
    expect(summaryText(build(example)).split(QUESTION)).toHaveLength(2)
    expect(summaryText(build(example))).toContain('Aguardando resposta · 17/12 · WhatsApp')
  })

  it('without entries, opens with “O que funcionou” and says there are no examples yet', () => {
    const [first] = paginate(empty).sections
    expect(first).toMatchObject({ title: 'O que funcionou', items: [] })
    expect(first!.empty[0]).toContain('Ainda não')
  })

  it.each([
    ['ordinary', 'Texto de exemplo. '.repeat(49)],
    ['wide-letter', 'MWM@ WM% — '.repeat(60)],
    ['narrow-letter', 'il. í; '.repeat(200)],
    ['accented', 'ação útil não é só ÀÉÎÕÜ '.repeat(40)],
  ])('with 387 entries of %s text, fits on one page and gives a notice', (_testCase, note) => {
    const data = overflow(note)
    const page = paginate(data)
    expect(pageHeight(page)).toBeLessThanOrEqual(PAGE.height)
    expect(page.omitted).toBeGreaterThan(300)
    expect(page.notice).toContain(`${page.omitted} itens ficaram fora`)
    for (const { text, textWidth, width } of pageLines(page))
      expect(textWidth, text).toBeLessThanOrEqual(width)

    const fullDay = summaryText(build(data))
    for (const { note: written } of data.entries) if (written) expect(fullDay).toContain(written)
  })

  it('what the app writes has no score, conclusion or accusation', () => {
    const fromApp = [example, empty, overflow('Fato.')]
      .flatMap((data) => {
        const { notice, sections } = paginate(data)
        return [summaryText(build(data)), notice, ...sections.map(({ more }) => more)]
      })
      .join('\n')
    expect(fromApp).not.toMatch(
      /%|\d\s*\/\s*\d+ (apoios|dias)|\bnota\b|pontua|média|índice|descumpr|irregular|ilegal|viol|culpa|atrasad|ignorad|não respondeu|denúncia|melhor|pior|deveria/i,
    )
  })
})

describe('notice', () => {
  const { notice } = LANGUAGES['pt-BR'](REGIONS[0]!.terms).summary

  it.each([
    [1, 0, '1 item ficou fora desta página. O texto completo traz tudo.'],
    [2, 0, '2 itens ficaram fora desta página. O texto completo traz tudo.'],
    [0, 1, '1 item aparece só em parte. O texto completo traz tudo.'],
    [
      12,
      3,
      '12 itens ficaram fora desta página e 3 aparecem só em parte. O texto completo traz tudo.',
    ],
  ])('with %i left out and %i truncated', (omitted, truncated, expected) => {
    expect(notice(omitted, truncated)).toBe(expected)
  })
})
