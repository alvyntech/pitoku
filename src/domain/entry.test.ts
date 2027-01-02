import { describe, expect, it } from 'vitest'

import { prepareEntry, ENTRY_TYPES, type NewEntry } from './entry'

const date = '2026-03-02'

const all = {
  note: 'Uma frase.',
  role: 'principal',
  channel: 'whatsapp',
  hoursOut: 1.5,
  waiting: false,
  repliedOn: '2026-03-04',
  supportId: 'support-1',
} as const

const empty = {
  note: null,
  role: null,
  channel: null,
  hoursOut: null,
  waiting: false,
  repliedOn: null,
  supportId: null,
}

it.each(ENTRY_TYPES)('%s: only the date is required', (type) => {
  expect(prepareEntry({ type, date })).toEqual({ type, date, ...empty })
  expect(() => prepareEntry({ type } as NewEntry)).toThrow('Dados inválidos: date')
})

it.each([
  ['full_day', {}],
  ['short_day', { role: 'principal', hoursOut: 1.5 }],
  ['stay_home', { role: 'principal' }],
  ['incident', { role: 'principal' }],
  ['chat', { role: 'principal', channel: 'whatsapp', repliedOn: '2026-03-04' }],
  ['worked', { supportId: 'support-1' }],
] as const)('%s saves the note and only its own fields', (type, fields) => {
  expect(prepareEntry({ type, date, ...all })).toEqual({
    type,
    date,
    ...empty,
    note: 'Uma frase.',
    ...fields,
  })
})

it('a note with only spaces becomes empty', () => {
  expect(prepareEntry({ type: 'incident', date, note: ' \n ' }).note).toBeNull()
})

it('a chat that goes back to waiting for a reply loses the date of the reply', () => {
  const chat = { type: 'chat', date, repliedOn: '2026-03-04' } as const
  expect(prepareEntry({ ...chat, waiting: true })).toMatchObject({
    waiting: true,
    repliedOn: null,
  })
})

describe('rejects, without repeating in the error what was written', () => {
  it.each([
    ['type', { type: 'suspensao' }],
    ['date', { date: '2026-02-30' }],
    ['role', { role: 'Fulana de Tal' }],
    ['channel', { channel: 'pombo' }],
    ['repliedOn', { repliedOn: 'ontem' }],
  ])('%s', (field, change) => {
    const data = { type: 'chat', date, ...change } as NewEntry
    expect(() => prepareEntry(data)).toThrow(new RegExp(`^Dados inválidos: ${field}$`))
  })

  it.each([-1, 24.5, Number.NaN])('%s hours out', (hoursOut) => {
    expect(() => prepareEntry({ type: 'short_day', date, hoursOut })).toThrow(
      'Dados inválidos: hoursOut',
    )
  })
})
