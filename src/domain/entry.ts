import { checkDate, type IsoDate } from './date'
import { InvalidDataError } from './invalid-data'
import { textOrNull } from './text'

// The values below are stored in the database and in the backup. From the first invited family on, they
// cannot change. The name shown on the screen comes from the texts and the region.

export const ENTRY_TYPES = [
  'full_day',
  'short_day',
  'stay_home',
  'incident',
  'chat',
  'worked',
] as const
export type EntryType = (typeof ENTRY_TYPES)[number]

/** Who took part. It is a closed list, so that it never receives the name of a person. */
export const ROLES = [
  'teacher',
  'specialist_teacher',
  'support_staff',
  'principal',
  'coordinator',
  'front_office',
  'classmate_a',
  'other',
] as const
export type Role = (typeof ROLES)[number]

export const CHANNELS = [
  'whatsapp',
  'email',
  'phone_call',
  'written_note',
  'meeting',
  'in_person',
] as const
export type Channel = (typeof CHANNELS)[number]

export type EntryData = {
  type: EntryType
  date: IsoDate
  note: string | null
  role: Role | null
  channel: Channel | null
  hoursOut: number | null
  waiting: boolean
  /** The day the school replied to the chat, as reported by the family. */
  repliedOn: IsoDate | null
  supportId: string | null
}

export type Entry = EntryData & {
  id: string
  profileId: string
  /** The instant it was saved, in ISO 8601 and UTC. */
  createdAt: string
}

/** What the entry was like before an edit. */
export type EntryVersion = {
  id: string
  /** The instant of the edit that replaced this version, in ISO 8601 and UTC. */
  changedAt: string
  data: EntryData
}

/** The type comes from the button tapped. The date is the only field the family has to fill in. */
export type NewEntry = Pick<EntryData, 'type' | 'date'> & Partial<EntryData>

type TypeField = Exclude<keyof EntryData, 'type' | 'date' | 'note'>

/** What each type accepts, besides the date and the note. */
export const FIELDS_BY_TYPE: Record<EntryType, readonly TypeField[]> = {
  full_day: [],
  short_day: ['hoursOut', 'role'],
  stay_home: ['role'],
  incident: ['role'],
  chat: ['role', 'channel', 'waiting', 'repliedOn'],
  worked: ['supportId'],
}

function oneOf<T extends string>(value: T | null, list: readonly T[], field: string): T | null {
  if (value !== null && !list.includes(value)) throw new InvalidDataError(field)
  return value
}

/**
 * Checks and completes the data before saving. A field that does not belong to the type becomes empty: when a
 * chat becomes an incident, the channel leaves the entry and remains in the previous version.
 */
export function prepareEntry(data: NewEntry): EntryData {
  const { type } = data
  if (!ENTRY_TYPES.includes(type)) throw new InvalidDataError('type')

  const field = <C extends TypeField>(name: C) =>
    FIELDS_BY_TYPE[type].includes(name) ? (data[name] ?? null) : null

  const hoursOut = field('hoursOut')
  if (hoursOut !== null && !(hoursOut >= 0 && hoursOut <= 24)) {
    throw new InvalidDataError('hoursOut')
  }
  const waiting = field('waiting') ?? false
  const repliedOn = waiting ? null : field('repliedOn')

  return {
    type,
    date: checkDate(data.date),
    note: textOrNull(data.note),
    role: oneOf(field('role'), ROLES, 'role'),
    channel: oneOf(field('channel'), CHANNELS, 'channel'),
    hoursOut,
    waiting,
    repliedOn: repliedOn === null ? null : checkDate(repliedOn, 'repliedOn'),
    supportId: field('supportId'),
  }
}

/** Reporting the day of the reply is enough for the chat to stop waiting. */
export function changeEntry(before: EntryData, changes: Partial<EntryData>): EntryData {
  const replied = changes.repliedOn != null ? { waiting: false } : {}
  return prepareEntry({ ...before, ...replied, ...changes })
}

export function sameData(a: EntryData, b: EntryData): boolean {
  return (Object.keys(a) as (keyof EntryData)[]).every((field) => a[field] === b[field])
}
