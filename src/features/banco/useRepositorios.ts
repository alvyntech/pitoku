import { randomUUID } from 'expo-crypto'
import { useMemo } from 'react'

import { criarRepositorios, type Repositorios } from '@/data/repositories'
import { useBanco } from './PortaDoBanco'

const doAparelho = { novoId: randomUUID, agora: () => new Date() }

/** O jeito de uma tela ler e guardar dados. Só funciona dentro de `PortaDoBanco`. */
export function useRepositorios(): Repositorios {
  const banco = useBanco()
  return useMemo(() => criarRepositorios(banco, doAparelho), [banco])
}
