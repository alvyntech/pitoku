import { InvalidDataError } from './invalid-data'
import { requiredText } from './text'

/** Só o que a família precisa para reconhecer o diário. Nome completo e nascimento não entram. */
export type ProfileData = {
  nickname: string
  /** A posição em `grades` da localidade, e não o texto. */
  grade: number
  /** O `code` da localidade. */
  region: string
}

export type Profile = ProfileData & { id: string }

export function prepareProfile(data: ProfileData): ProfileData {
  const { grade } = data
  if (!Number.isInteger(grade) || grade < 0) throw new InvalidDataError('grade')
  return {
    nickname: requiredText(data.nickname, 'nickname'),
    grade,
    region: requiredText(data.region, 'region'),
  }
}
