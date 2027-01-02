import { checkDate, type IsoDate } from './date'
import { InvalidDataError } from './invalid-data'
import { textOrNull } from './text'

// Os valores abaixo ficam no banco e na cópia. Não mudam depois de publicados. O nome que aparece
// na tela vem dos textos e da localidade.

export const ENTRY_TYPES = [
  'full_day',
  'short_day',
  'stay_home',
  'incident',
  'chat',
  'worked',
] as const
export type EntryType = (typeof ENTRY_TYPES)[number]

/** Quem participou. É uma lista fechada, para nunca receber o nome de uma pessoa. */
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
  /** O dia em que a escola respondeu à conversa, informado pela família. */
  repliedOn: IsoDate | null
  supportId: string | null
}

export type Entry = EntryData & {
  id: string
  profileId: string
  /** O instante em que foi guardado, em ISO 8601 e UTC. */
  createdAt: string
}

/** Como o registro estava antes de uma edição. */
export type EntryVersion = {
  id: string
  /** O instante da edição que substituiu esta versão, em ISO 8601 e UTC. */
  changedAt: string
  data: EntryData
}

/** O tipo vem do botão tocado. A data é o único campo que a família precisa preencher. */
export type NewEntry = Pick<EntryData, 'type' | 'date'> & Partial<EntryData>

type TypeField = Exclude<keyof EntryData, 'type' | 'date' | 'note'>

/** O que cada tipo aceita, além da data e da nota. */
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
 * Confere e completa os dados antes de guardar. Um campo que não é do tipo fica vazio: ao trocar uma
 * conversa por um incidente, o meio sai do registro e continua na versão anterior.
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

/** Informar só o dia da resposta já basta para a conversa deixar de aguardar. */
export function changeEntry(before: EntryData, changes: Partial<EntryData>): EntryData {
  const replied = changes.repliedOn != null ? { waiting: false } : {}
  return prepareEntry({ ...before, ...replied, ...changes })
}

export function sameData(a: EntryData, b: EntryData): boolean {
  return (Object.keys(a) as (keyof EntryData)[]).every((field) => a[field] === b[field])
}
