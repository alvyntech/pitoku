import { checkDate, type IsoDate } from './date'
import { InvalidDataError } from './invalid-data'
import {
  FIELDS_BY_TYPE,
  CHANNELS,
  ROLES,
  ENTRY_TYPES,
  type Channel,
  type NewEntry,
  type Role,
  type EntryType,
} from './entry'

/** An entry that is still being written. Keeps what the person typed, without correcting it. */
export type Draft = {
  type: EntryType
  date: IsoDate
  note: string
  role: Role | null
  channel: Channel | null
  /** As it was typed, because “1,” is a step on the way to “1,5”. */
  hoursOut: string
  waiting: boolean
  supportId: string | null
}

export const newDraft = (type: EntryType, date: IsoDate): Draft => ({
  type,
  date,
  note: '',
  role: null,
  channel: null,
  hoursOut: '',
  waiting: false,
  supportId: null,
})

/**
 * Does the type ask for this field? The rest stays in the draft, in case the person goes back to the
 * previous type.
 */
export const usesField = (
  { type }: Pick<Draft, 'type'>,
  field: 'role' | 'channel' | 'hoursOut' | 'waiting' | 'supportId',
): boolean => FIELDS_BY_TYPE[type].includes(field)

const OPTIONAL_FIELDS = ['role', 'channel', 'hoursOut', 'waiting', 'supportId'] as const

/**
 * The fields with something written, even those the type does not show. The note is left out: every type
 * has it.
 */
const filledFields = (draft: Draft) =>
  OPTIONAL_FIELDS.filter((field) => {
    const value = draft[field]
    return typeof value === 'string' ? value.trim() !== '' : value === true
  })

/**
 * Is there anything visible that would be lost? The type and the date do not count: one tap brings them
 * back.
 */
export const hasContent = (draft: Draft): boolean =>
  draft.note.trim() !== '' || filledFields(draft).some((field) => usesField(draft, field))

/** Like `hasContent`, but also counts what comes back if the person changes the type again. */
export const hasAnyText = (draft: Draft): boolean =>
  draft.note.trim() !== '' || filledFields(draft).length > 0

/** Reads “1,5” or “1.5”. Blank is null. */
export function parseHours(text: string): number | null {
  const clean = text.trim()
  if (clean === '') return null
  const hours = /^\d+([.,]\d*)?$/.test(clean) ? Number(clean.replace(',', '.')) : NaN
  if (!(hours <= 24)) throw new InvalidDataError('hoursOut')
  return hours
}

/** The opposite of `parseHours`: shows 1.5 as “1,5”. */
export const formatHours = (hours: number | null): string =>
  hours === null ? '' : String(hours).replace('.', ',')

export function isValidHours(text: string): boolean {
  try {
    parseHours(text)
    return true
  } catch {
    return false
  }
}

/** Passes on only what the person reported. Nothing is inferred from the note. */
export const entryFromDraft = (draft: Draft): NewEntry => ({
  ...draft,
  // Badly written hours from before a change of type must not prevent saving.
  hoursOut: usesField(draft, 'hoursOut') ? parseHours(draft.hoursOut) : null,
})

export const isEntryType = (value: unknown): value is EntryType =>
  (ENTRY_TYPES as readonly unknown[]).includes(value)

const oneOf = <T extends string>(value: unknown, list: readonly T[]): T | null =>
  list.find((item) => item === value) ?? null
const text = (value: unknown): string => (typeof value === 'string' ? value : '')

/**
 * Reads what was saved, maybe by another version of the app. A field that is no good becomes empty, so
 * the rest is not lost. Without a type or a date, there is no draft.
 */
export function parseDraft(json: string): Draft | null {
  try {
    const parsed = JSON.parse(json) as Record<string, unknown>
    if (!isEntryType(parsed.type)) return null
    return {
      type: parsed.type,
      date: checkDate(text(parsed.date)),
      note: text(parsed.note),
      role: oneOf(parsed.role, ROLES),
      channel: oneOf(parsed.channel, CHANNELS),
      hoursOut: text(parsed.hoursOut),
      waiting: parsed.waiting === true,
      supportId: text(parsed.supportId) || null,
    }
  } catch {
    return null
  }
}
