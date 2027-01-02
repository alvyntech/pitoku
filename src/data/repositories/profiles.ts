import { prepareProfile, type ProfileData, type Profile } from '@/domain/profile'
import type { Connection } from '../database/connection'
import { writeOne, type Runtime } from './runtime'

export function profileRepository(connection: Connection, { newId, now }: Runtime) {
  return {
    /** The v1 profile: the app shows only one. Null before onboarding. */
    current: () =>
      connection.getFirstAsync<Profile>(
        `SELECT id, nickname, grade, region
         FROM profile ORDER BY created_at, rowid LIMIT 1`,
        [],
      ),

    async create(data: ProfileData): Promise<Profile> {
      const profile = { id: newId(), ...prepareProfile(data) }
      await writeOne(
        connection,
        `INSERT INTO profile (id, nickname, grade, region, created_at)
         VALUES (?, ?, ?, ?, ?)`,
        [profile.id, profile.nickname, profile.grade, profile.region, now().toISOString()],
      )
      return profile
    },

    async edit(id: string, data: ProfileData): Promise<Profile> {
      const profile = { id, ...prepareProfile(data) }
      await writeOne(
        connection,
        'UPDATE profile SET nickname = ?, grade = ?, region = ? WHERE id = ?',
        [profile.nickname, profile.grade, profile.region, id],
      )
      return profile
    },
  }
}
