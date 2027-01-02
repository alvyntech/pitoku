import { randomUUID } from 'expo-crypto'
import { useMemo } from 'react'

import { createRepositories, type Repositories } from '@/data/repositories'
import { useBanco } from './PortaDoBanco'

const doAparelho = { newId: randomUUID, now: () => new Date() }

/** O jeito de uma tela ler e guardar dados. Só funciona dentro de `PortaDoBanco`. */
export function useRepositorios(): Repositories {
  const banco = useBanco()
  return useMemo(() => createRepositories(banco, doAparelho), [banco])
}
