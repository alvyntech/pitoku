import { inicial } from './0001-inicial'
import { rascunho } from './0002-rascunho'

/**
 * Em ordem: a posição é a versão do banco. Só acrescente no fim. Uma migração que já saiu em uma
 * versão do app não muda mais, porque não roda de novo em quem já passou por ela.
 */
export const MIGRACOES: readonly string[] = [inicial, rascunho]
