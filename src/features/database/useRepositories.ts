import { randomUUID } from 'expo-crypto'
import { useMemo } from 'react'

import { createRepositories, type Repositories } from '@/data/repositories'
import { useDatabase } from './DatabaseGate'

const fromDevice = { newId: randomUUID, now: () => new Date() }

/** O jeito de uma tela ler e guardar dados. Só funciona dentro de `DatabaseGate`. */
export function useRepositories(): Repositories {
  const database = useDatabase()
  return useMemo(() => createRepositories(database, fromDevice), [database])
}
