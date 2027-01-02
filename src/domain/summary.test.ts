import { describe, expect, it } from 'vitest'
import { InvalidDataError } from './invalid-data'
import { prepareEntry, type NewEntry, type Entry } from './entry'
import {
  buildSummary,
  SUMMARY_SECTIONS,
  summaryText,
  type SummaryData,
  type SummaryOptions,
  type SummarySectionId,
  type SummaryTexts,
} from './summary'

// Só o bastante para ver a regra. Os textos de verdade são conferidos em tests/summary.test.ts.
const section = (id: string) => ({ title: id, empty: `${id} vazio` })
const texts: SummaryTexts = {
  summary: {
    title: 'Reunião',
    period: (start, end) => `${start}/${end}`,
    day: (date, withYear) => (withYear ? date : date.slice(5)),
    sections: {
      worked: section('worked'),
      days: section('days'),
      incidents: section('incidents'),
      chats: section('chats'),
      supports: section('supports'),
      goals: section('goals'),
    },
    fullDays: (n) => `${n} completos`,
    shortDays: (n) => `${n} encurtados`,
    stayHomeRequests: (n) => `${n} pedidos`,
    reportedHours: (n) => `${n} h somadas`,
    hoursOut: (n) => `${n} h`,
    repliedOn: (day) => `respondida ${day}`,
    supportAnswer: (answer, n) => `${answer} ${n}`,
    unansweredSupport: 'sem marcação',
    signature: 'Família',
  },
  entry: {
    waiting: 'Aguardando',
    types: {
      full_day: { title: 'Completo' },
      short_day: { title: 'Encurtado' },
      stay_home: { title: 'Casa' },
      incident: { title: 'Incidente' },
      chat: { title: 'Conversa' },
      worked: { title: 'Funcionou' },
    },
    roles: {
      teacher: 'Professor',
      specialist_teacher: 'AEE',
      support_staff: 'Apoio',
      principal: 'Direção',
      coordinator: 'Coordenação',
      front_office: 'Secretaria',
      classmate_a: 'Colega A',
      other: 'Outro',
    },
    channels: {
      whatsapp: 'WhatsApp',
      email: 'E-mail',
      phone_call: 'Ligação',
      written_note: 'Bilhete',
      meeting: 'Reunião',
      in_person: 'Pessoalmente',
    },
  },
  weeklyReview: { answers: { yes: 'Sim', partly: 'Em parte', no: 'Não', not_sure: 'Não sei' } },
  plan: { goals: { question: 'Como vamos saber?' } },
}

let n = 0
const entry = (next: NewEntry, createdAt = '2026-12-01T12:00:00.000Z'): Entry => ({
  id: `r${++n}`,
  profileId: 'p1',
  createdAt,
  ...prepareEntry(next),
})
const support = (id: string, archived = false) => ({
  id,
  profileId: 'p1',
  text: `Apoio ${id}`,
  archived,
})
const goal = (id: string, criterion: string | null, archived = false) => ({
  id,
  profileId: 'p1',
  text: `Meta ${id}`,
  criterion,
  archived,
})

const DECEMBER: SummaryOptions = { start: '2026-12-01', end: '2026-12-31' }
const build = (data: Partial<SummaryData> = {}, options = DECEMBER) =>
  buildSummary(
    {
      nickname: 'Léo',
      grade: '8º ano',
      entries: [],
      supports: [],
      goals: [],
      reviews: [],
      ...data,
    },
    options,
    texts,
  )
const items = (id: SummarySectionId, ...args: Parameters<typeof build>) =>
  build(...args).sections.find((found) => found.id === id)!.items
const lines = (...args: Parameters<typeof items>) => items(...args).map(({ text }) => text)

describe('sections', () => {
  it('opens with what worked and always follows the same order', () => {
    expect(build().sections.map(({ id }) => id)).toEqual([...SUMMARY_SECTIONS])
    expect(SUMMARY_SECTIONS[0]).toBe('worked')
  })

  it('shows only the ones turned on, in the order of the document, and never turns off the first', () => {
    const ids = (sections: SummaryOptions['sections']) =>
      build({}, { ...DECEMBER, sections }).sections.map(({ id }) => id)
    expect(ids(['goals', 'days'])).toEqual(['worked', 'days', 'goals'])
    expect(ids([])).toEqual(['worked'])
  })

  it('without entries in the period, keeps the sections and says that they are empty', () => {
    const old = entry({ type: 'worked', date: '2026-11-30', note: 'De novembro' })
    const summary = build({ entries: [old] })
    expect(summary.sections.every((s) => s.items.length === 0)).toBe(true)
    expect(summaryText(summary)).toBe(
      [
        'Reunião',
        'Léo · 8º ano · 2026-12-01/2026-12-31',
        ...SUMMARY_SECTIONS.flatMap((id) => ['', id, `${id} vazio`]),
        '',
        'Família',
      ].join('\n'),
    )
  })
})

describe('period', () => {
  it('includes the first and the last day', () => {
    const entries = ['2026-11-30', '2026-12-01', '2026-12-31', '2027-01-01'].map((date) =>
      entry({ type: 'incident', date, note: 'x' }),
    )
    expect(lines('incidents', { entries })).toEqual(['12-31 · x', '12-01 · x'])
  })

  it('shows the year when the period goes from one year to another', () => {
    const entries = [entry({ type: 'incident', date: '2026-12-31', note: 'x' })]
    const options = { start: '2026-12-01', end: '2027-01-31' }
    expect(lines('incidents', { entries }, options)).toEqual(['2026-12-31 · x'])
  })

  it.each([
    ['a reversed period', '2026-12-31', '2026-12-01'],
    ['a period with a day that does not exist', '2026-02-30', '2026-12-01'],
  ])('rejects %s', (_testCase, start, end) => {
    expect(() => build({}, { start, end })).toThrow(InvalidDataError)
  })
})

describe('entries', () => {
  it('go from the most recent to the oldest, in any order of arrival, without changing the list', () => {
    const entries = [
      entry({ type: 'worked', date: '2026-12-02', note: 'a' }),
      entry({ type: 'worked', date: '2026-12-09', note: 'b' }, '2026-12-09T10:00:00.000Z'),
      entry({ type: 'worked', date: '2026-12-09', note: 'c' }, '2026-12-09T11:00:00.000Z'),
    ]
    const before = [...entries]
    const expected = ['12-09 · c', '12-09 · b', '12-02 · a']
    expect(lines('worked', { entries })).toEqual(expected)
    expect(entries).toEqual(before)
    expect(lines('worked', { entries: entries.toReversed() })).toEqual(expected)
  })

  it('includes the support that helped, even if it has already been archived', () => {
    const entries = [entry({ type: 'worked', date: '2026-12-02', supportId: 'a1', note: 'x' })]
    expect(lines('worked', { entries, supports: [support('a1', true)] })).toEqual([
      '12-02 · Apoio a1 · x',
    ])
  })

  it('with only the date, says the type', () => {
    const entries = [entry({ type: 'worked', date: '2026-12-02' })]
    expect(lines('worked', { entries })).toEqual(['12-02 · Funcionou'])
  })

  it('includes the whole text of the family, on one line', () => {
    const entries = [entry({ type: 'incident', date: '2026-12-02', note: 'Um.\n\nDois.' })]
    expect(lines('incidents', { entries })).toEqual(['12-02 · Um. Dois.'])
  })

  it('the facts of an entry do not change when the period starts to show the year', () => {
    const entries = [
      entry({ type: 'incident', date: '2026-12-02', note: 'x' }),
      entry({ type: 'short_day', date: '2026-12-03', hoursOut: 1 }),
    ]
    const long = { start: '2026-12-01', end: '2027-01-31' }
    expect(lines('incidents', { entries }, long)).not.toEqual(lines('incidents', { entries }))
    const facts = (id: SummarySectionId, period?: typeof long) =>
      items(id, { entries }, period)
        .filter((item) => item.id !== 'count')
        .map((item) => item.facts)
    for (const id of ['incidents', 'days'] as const) {
      expect(facts(id)).toHaveLength(1)
      expect(facts(id, long)).toEqual(facts(id))
    }
  })

  it('the same count in another period is another fact, for the days and for the supports', () => {
    const data = {
      entries: [entry({ type: 'full_day', date: '2026-12-10' })],
      supports: [support('a1')],
      reviews: [{ supportId: 'a1', week: '2026-12-07', answer: 'yes' as const }],
    }
    const long = { start: '2026-10-01', end: '2026-12-31' }
    for (const id of ['days', 'supports'] as const) {
      expect(lines(id, data, long)).toEqual(lines(id, data))
      expect(items(id, data, long)[0]!.facts).not.toBe(items(id, data)[0]!.facts)
    }
  })

  it('keeps the id of each one, so that the screen can hide an item', () => {
    const entries = [entry({ type: 'incident', date: '2026-12-02' })]
    expect(items('incidents', { entries })[0]!.id).toBe(entries[0]!.id)
  })
})

describe('days', () => {
  it('counts the days, adds up the hours and lists the short days, the stay-home requests and the full days with a note', () => {
    const entries = [
      entry({ type: 'full_day', date: '2026-12-01', note: 'Ficou até o fim.' }),
      entry({ type: 'full_day', date: '2026-11-30', note: 'De novembro' }),
      entry({ type: 'full_day', date: '2026-12-05' }),
      entry({ type: 'short_day', date: '2026-12-02', hoursOut: 1.1 }),
      entry({ type: 'short_day', date: '2026-12-03', hoursOut: 2.2, role: 'principal' }),
      entry({ type: 'stay_home', date: '2026-12-04', note: 'Manutenção na sala.' }),
    ]
    expect(lines('days', { entries })).toEqual([
      '2 completos · 2 encurtados · 3.3 h somadas · 1 pedidos',
      '12-04 · Casa · Manutenção na sala.',
      '12-03 · Encurtado · Direção · 2.2 h',
      '12-02 · Encurtado · 1.1 h',
      '12-01 · Completo · Ficou até o fim.',
    ])
  })

  it('counts once the day that was added twice', () => {
    const entries = [1, 2].map(() => entry({ type: 'short_day', date: '2026-12-02' }))
    expect(lines('days', { entries })[0]).toBe('1 encurtados')
  })
})

describe('chats', () => {
  it('start with the ones waiting for a reply', () => {
    const entries = [
      entry({
        type: 'chat',
        date: '2026-12-09',
        channel: 'email',
        role: 'teacher',
        note: 'x',
        repliedOn: '2026-12-10',
      }),
      entry({ type: 'chat', date: '2026-12-02', waiting: true }),
    ]
    expect(lines('chats', { entries })).toEqual([
      'Aguardando · 12-02 · Conversa',
      '12-09 · respondida 12-10 · E-mail · Professor · x',
    ])
  })
})

describe('reply to a chat', () => {
  it('shows the year when it arrives in a different year from the chat', () => {
    const entries = [
      entry({ type: 'chat', date: '2026-12-17', note: 'x', repliedOn: '2027-01-10' }),
    ]
    expect(lines('chats', { entries })).toEqual(['12-17 · respondida 2027-01-10 · x'])
  })
})

describe('supports', () => {
  const review = (supportId: string, week: string, answer: 'yes' | 'no' | 'not_sure') => ({
    supportId,
    week,
    answer,
  })

  it('count the weeks that touch the period, in the order of the answers', () => {
    const reviews = [
      review('a1', '2026-11-23', 'yes'), // acaba em 29 de novembro
      review('a1', '2026-11-30', 'no'), // acaba em 6 de dezembro
      review('a1', '2026-12-07', 'yes'),
      review('a1', '2026-12-28', 'yes'),
      review('a1', '2027-01-04', 'not_sure'),
    ]
    expect(lines('supports', { supports: [support('a1'), support('a2')], reviews })).toEqual([
      'Apoio a1 · Sim 2, Não 1',
      'Apoio a2 · sem marcação',
    ])
  })

  it('an archived one appears only if it has an answer in the period', () => {
    const supports = [support('a1', true), support('a2', true)]
    const reviews = [review('a1', '2026-12-07', 'yes'), review('a2', '2026-10-05', 'yes')]
    expect(lines('supports', { supports, reviews })).toEqual(['Apoio a1 · Sim 1'])
  })
})

describe('goals', () => {
  const goals = [
    goal('m1', 'Em 3 de 5'),
    goal('m2', null),
    goal('m3', null, true),
    goal('m4', 'x', true),
    goal('m5', null),
  ]

  it('every active goal without a criterion gets the question, before the others', () => {
    expect(items('goals', { goals }).map(({ id, text, question }) => [id, text, question])).toEqual(
      [
        ['m2', 'Meta m2', 'Como vamos saber?'],
        ['m5', 'Meta m5', 'Como vamos saber?'],
        ['m1', 'Meta m1 · Em 3 de 5', null],
      ],
    )
  })

  it('the question is also in the full text', () => {
    expect(summaryText(build({ goals }))).toContain(
      '• Meta m2\n  Como vamos saber?\n• Meta m5\n  Como vamos saber?\n• Meta m1 · Em 3 de 5',
    )
  })
})
