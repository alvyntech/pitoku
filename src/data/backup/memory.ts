import { openDatabaseAsync } from 'expo-sqlite'

import type { OpenMemory } from './diary'

/** An in-memory database that never goes to disk. Each call opens a new one. */
export const openMemory: OpenMemory = () =>
  openDatabaseAsync(':memory:', { useNewConnection: true })
