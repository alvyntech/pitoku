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

/** Um registro que ainda está sendo escrito. Guarda o que a pessoa digitou, sem corrigir. */
export type Draft = {
  type: EntryType
  date: IsoDate
  note: string
  role: Role | null
  channel: Channel | null
  /** Como foi digitado, porque “1,” é um passo no meio de “1,5”. */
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

/** O tipo pede este campo? O resto fica no rascunho, para o caso de a pessoa voltar ao tipo anterior. */
export const usesField = (
  { type }: Pick<Draft, 'type'>,
  field: 'role' | 'channel' | 'hoursOut' | 'waiting' | 'supportId',
): boolean => FIELDS_BY_TYPE[type].includes(field)

const OPTIONAL_FIELDS = ['role', 'channel', 'hoursOut', 'waiting', 'supportId'] as const

/** Os campos com algo escrito, mesmo os que o tipo não mostra. A nota fica de fora: todo tipo a tem. */
const filledFields = (draft: Draft) =>
  OPTIONAL_FIELDS.filter((field) => {
    const value = draft[field]
    return typeof value === 'string' ? value.trim() !== '' : value === true
  })

/** Há algo à vista que se perderia? O tipo e a data não contam: um toque os traz de volta. */
export const hasContent = (draft: Draft): boolean =>
  draft.note.trim() !== '' || filledFields(draft).some((field) => usesField(draft, field))

/** Como `hasContent`, mas conta também o que volta se a pessoa trocar de tipo outra vez. */
export const hasAnyText = (draft: Draft): boolean =>
  draft.note.trim() !== '' || filledFields(draft).length > 0

/** Lê “1,5” ou “1.5”. Em branco é nulo. */
export function parseHours(text: string): number | null {
  const clean = text.trim()
  if (clean === '') return null
  const hours = /^\d+([.,]\d*)?$/.test(clean) ? Number(clean.replace(',', '.')) : NaN
  if (!(hours <= 24)) throw new InvalidDataError('hoursOut')
  return hours
}

/** O contrário de `parseHours`: mostra 1.5 como “1,5”. */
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

/** Só passa adiante o que a pessoa informou. Nada é deduzido da nota. */
export const entryFromDraft = (draft: Draft): NewEntry => ({
  ...draft,
  // Horas mal escritas antes de trocar de tipo não podem impedir de guardar.
  hoursOut: usesField(draft, 'hoursOut') ? parseHours(draft.hoursOut) : null,
})

export const isEntryType = (value: unknown): value is EntryType =>
  (ENTRY_TYPES as readonly unknown[]).includes(value)

const oneOf = <T extends string>(value: unknown, list: readonly T[]): T | null =>
  list.find((item) => item === value) ?? null
const text = (value: unknown): string => (typeof value === 'string' ? value : '')

/**
 * Lê o que foi guardado, talvez por outra versão do app. Um campo que não serve fica vazio, para não
 * perder o resto. Sem tipo ou data não há rascunho.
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
