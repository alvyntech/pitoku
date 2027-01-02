import { expect, it } from 'vitest'

import {
  dataFromEdit,
  editFromEntry,
  editChanged,
  isReplyBeforeChat,
  replyStatus,
} from './entry-edit'
import { changeEntry, prepareEntry, type NewEntry } from './entry'

const EXAMPLES: NewEntry[] = [
  { type: 'full_day', date: '2026-03-02' },
  { type: 'short_day', date: '2026-03-02', hoursOut: 1.25, role: 'principal', note: 'Saiu.' },
  { type: 'stay_home', date: '2026-03-02', role: 'front_office' },
  { type: 'incident', date: '2026-03-02', role: 'classmate_a', note: 'O sinal\ntocou.' },
  { type: 'chat', date: '2026-03-02', channel: 'email', waiting: true },
  { type: 'chat', date: '2026-03-02', role: 'teacher', repliedOn: '2026-03-04' },
  { type: 'worked', date: '2026-03-02', supportId: 'support-1' },
]
const chat = editFromEntry(prepareEntry(EXAMPLES[5]!))

it.each(EXAMPLES)('opening and saving $type without touching it changes nothing', (example) => {
  const data = prepareEntry(example)
  expect(changeEntry(data, dataFromEdit(editFromEntry(data)))).toEqual(data)
})

it('clearing a field is also a change', () => {
  const before = prepareEntry(EXAMPLES[1]!)
  const edit = { ...editFromEntry(before), note: '', role: null, hoursOut: '' }
  expect(editChanged(editFromEntry(before), edit)).toBe(true)
  expect(changeEntry(before, dataFromEdit(edit))).toMatchObject({
    note: null,
    role: null,
    hoursOut: null,
  })
})

it('the reply goes from replied to waiting and to not given', () => {
  const before = prepareEntry(EXAMPLES[5]!)
  expect(replyStatus(chat)).toBe('replied')

  // The day stays on the screen, but does not go to the diary.
  const waiting = { ...chat, waiting: true }
  expect(replyStatus(waiting)).toBe('waiting')
  expect(changeEntry(before, dataFromEdit(waiting))).toMatchObject({
    waiting: true,
    repliedOn: null,
  })

  const none = { ...chat, repliedOn: null }
  expect(replyStatus(none)).toBe('none')
  expect(changeEntry(before, dataFromEdit(none))).toMatchObject({
    waiting: false,
    repliedOn: null,
  })
})

it('flags the reply before the chat, and only when the reply goes to the diary', () => {
  expect(isReplyBeforeChat(chat)).toBe(false)
  expect(isReplyBeforeChat({ ...chat, date: '2026-03-04' })).toBe(false)
  const before = { ...chat, date: '2026-03-05' }
  expect(isReplyBeforeChat(before)).toBe(true)
  expect(isReplyBeforeChat({ ...before, waiting: true })).toBe(false)
  expect(isReplyBeforeChat({ ...before, type: 'incident' })).toBe(false)
})
