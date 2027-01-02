import { describe, expect, it } from 'vitest'

import {
  isValidHours,
  parseHours,
  parseDraft,
  newDraft,
  entryFromDraft,
  hasAnyText,
  hasContent,
  type Draft,
} from './draft'
import { prepareEntry, ENTRY_TYPES } from './entry'

const date = '2026-03-02'

const full = {
  note: 'A direção ligou às 10 h. Saiu 2 h antes e ninguém respondeu.',
  role: 'principal',
  channel: 'phone_call',
  hoursOut: '1,5',
  waiting: true,
  supportId: 'support-1',
} as const

const saved = (draft: Draft) => prepareEntry(entryFromDraft(draft))

describe.each(ENTRY_TYPES)('%s', (type) => {
  it('with only the date, it can already be saved', () => {
    expect(saved(newDraft(type, date))).toEqual({
      type,
      date,
      note: null,
      role: null,
      channel: null,
      hoursOut: null,
      waiting: false,
      repliedOn: null,
      supportId: null,
    })
  })

  // ADR 0003: the note mentions hours, who called and a reply, and the app takes none of that from it.
  it('saves the note as it was written and does not infer any field', () => {
    const empty = saved(newDraft(type, date))
    expect(saved({ ...newDraft(type, date), note: full.note })).toEqual({
      ...empty,
      note: full.note,
    })
  })
})

it.each([
  ['full_day', {}],
  ['short_day', { hoursOut: 1.5, role: 'principal' }],
  ['stay_home', { role: 'principal' }],
  ['incident', { role: 'principal' }],
  ['chat', { role: 'principal', channel: 'phone_call', waiting: true }],
  ['worked', { supportId: 'support-1' }],
] as const)('%s takes only its own fields to the diary', (type, fields) => {
  const empty = saved(newDraft(type, date))
  expect(saved({ type, date, ...full })).toEqual({ ...empty, note: full.note, ...fields })
})

it('badly written hours do not prevent saving after changing the type', () => {
  const draft = { ...newDraft('short_day', date), hoursOut: '99' }
  expect(() => entryFromDraft(draft)).toThrow('Invalid data: hoursOut')
  expect(saved({ ...draft, type: 'incident' }).hoursOut).toBeNull()
})

it.each([
  ['', null],
  ['  ', null],
  ['2', 2],
  ['1,5', 1.5],
  ['1.25', 1.25],
  [' 1, ', 1],
  ['0', 0],
  ['24', 24],
])('parses %j as %s hours', (text, hours) => {
  expect(parseHours(text)).toBe(hours)
  expect(isValidHours(text)).toBe(true)
})

it.each(['25', '24,1', '-1', '1,5,0', 'duas', '1e1', ',5', '1h30'])('rejects %j', (text) => {
  expect(isValidHours(text)).toBe(false)
  expect(() => parseHours(text)).toThrow(/^Invalid data: hoursOut$/)
})

describe('there is something that would be lost', () => {
  it('no, with only the type and the date', () => {
    for (const type of ENTRY_TYPES) expect(hasContent(newDraft(type, date))).toBe(false)
    expect(hasContent({ ...newDraft('incident', date), note: ' \n ' })).toBe(false)
    expect(hasAnyText({ ...newDraft('incident', date), note: ' \n ' })).toBe(false)
  })

  it.each([
    ['incident', { note: 'Uma frase' }],
    ['incident', { role: 'principal' }],
    ['chat', { channel: 'email' }],
    ['chat', { waiting: true }],
    ['short_day', { hoursOut: '1' }],
    ['worked', { supportId: 'support-1' }],
  ] as const)('yes, in %s with %o', (type, field) => {
    expect(hasContent({ ...newDraft(type, date), ...field })).toBe(true)
    // A full day has only the note. What it does not show does not hold the person on the screen.
    expect(hasContent({ ...newDraft('full_day', date), ...field })).toBe('note' in field)
    // But it is still written, and comes back with the previous type.
    expect(hasAnyText({ ...newDraft('full_day', date), ...field })).toBe(true)
  })
})

describe('the saved draft', () => {
  it('comes back the same, even in the middle of a word', () => {
    const draft: Draft = { type: 'chat', date, ...full, note: 'Perg ', hoursOut: '1,' }
    expect(parseDraft(JSON.stringify(draft))).toEqual(draft)
  })

  it('loses only the field that this version does not know', () => {
    const other = { type: 'chat', date, ...full, role: 'zelador', channel: 7, new: 'x' }
    expect(parseDraft(JSON.stringify(other))).toEqual({
      type: 'chat',
      date,
      ...full,
      role: null,
      channel: null,
    })
  })

  it.each(['{', 'null', '[]', '{"type":"suspension","date":"2026-03-02"}', '{"type":"chat"}'])(
    'is no good when it is %s',
    (json) => expect(parseDraft(json)).toBeNull(),
  )
})
