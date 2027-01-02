import type { Connection } from '../database/connection'
import { supportRepository } from './supports'
import { goalRepository } from './goals'
import type { Runtime } from './runtime'
import { profileRepository } from './profiles'
import { draftRepository } from './drafts'
import { entryRepository } from './entries'
import { reviewRepository } from './reviews'

export type Repositories = ReturnType<typeof createRepositories>

export function createRepositories(connection: Connection, runtime: Runtime) {
  return {
    profiles: profileRepository(connection, runtime),
    goals: goalRepository(connection, runtime),
    supports: supportRepository(connection, runtime),
    drafts: draftRepository(connection),
    entries: entryRepository(connection, runtime),
    reviews: reviewRepository(connection),
  }
}
