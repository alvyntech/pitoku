import { openDatabaseAsync } from 'expo-sqlite'

import type { AbrirMemoria } from './diary'

/** Um banco só na memória, que nunca vai para o disco. Cada chamada abre um novo. */
export const abrirMemoria: AbrirMemoria = () =>
  openDatabaseAsync(':memory:', { useNewConnection: true })
