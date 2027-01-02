import type { IsoDate } from './date'
import { formatHours, usesField, entryFromDraft, type Draft } from './draft'
import type { EntryData } from './entry'

/** A diary entry while the person corrects it. Besides the draft, it has the day of the reply. */
export type EntryEdit = Draft & { repliedOn: IsoDate | null }

export const editFromEntry = (entry: EntryData): EntryEdit => ({
  type: entry.type,
  date: entry.date,
  note: entry.note ?? '',
  role: entry.role,
  channel: entry.channel,
  hoursOut: formatHours(entry.hoursOut),
  waiting: entry.waiting,
  supportId: entry.supportId,
  repliedOn: entry.repliedOn,
})

/** Carries every field, including the blank ones: clearing a field is a change. */
export const dataFromEdit = (edit: EntryEdit): Partial<EntryData> => ({
  ...entryFromDraft(edit),
  repliedOn: edit.waiting ? null : edit.repliedOn,
})

export const editChanged = (before: EntryEdit, after: EntryEdit): boolean =>
  (Object.keys(before) as (keyof EntryEdit)[]).some((field) => before[field] !== after[field])

export type ReplyStatus = 'none' | 'waiting' | 'replied'

export function replyStatus(edit: EntryEdit): ReplyStatus {
  if (edit.waiting) return 'waiting'
  return edit.repliedOn === null ? 'none' : 'replied'
}

/** Changing the date of the chat can leave the reply before it. The person corrects that, not the app. */
export const isReplyBeforeChat = (edit: EntryEdit): boolean =>
  usesField(edit, 'waiting') && replyStatus(edit) === 'replied' && edit.repliedOn! < edit.date
