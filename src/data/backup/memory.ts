import { openDatabaseAsync } from 'expo-sqlite'

import type { OpenMemory } from './diary'

/** Um banco só na memória, que nunca vai para o disco. Cada chamada abre um novo. */
export const openMemory: OpenMemory = () =>
  openDatabaseAsync(':memory:', { useNewConnection: true })
