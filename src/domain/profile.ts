import { InvalidDataError } from './invalid-data'
import { requiredText } from './text'

/** Only what the family needs to recognize the diary. Full name and birth date are left out. */
export type ProfileData = {
  nickname: string
  /** The position in `grades` of the region, not the text. */
  grade: number
  /** The `code` of the region. */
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
