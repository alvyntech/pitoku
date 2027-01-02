import type { IsoDate } from './date'
import { formatHours, usesField, entryFromDraft, type Draft } from './draft'
import type { EntryData } from './entry'

/** Um registro do diário enquanto a pessoa o corrige. Além do rascunho, tem o dia da resposta. */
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

/** Vai com todos os campos, também os que ficaram em branco: limpar um campo é uma mudança. */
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

/** Mudar a data da conversa pode deixar a resposta antes dela. Quem corrige é a pessoa, e não o app. */
export const isReplyBeforeChat = (edit: EntryEdit): boolean =>
  usesField(edit, 'waiting') && replyStatus(edit) === 'replied' && edit.repliedOn! < edit.date
