import { initial } from './0001-initial'
import { draft } from './0002-draft'

/**
 * Em ordem: a posição é a versão do banco. Só acrescente no fim. Uma migração que já saiu em uma
 * versão do app não muda mais, porque não roda de novo em quem já passou por ela.
 */
export const MIGRATIONS: readonly string[] = [initial, draft]
