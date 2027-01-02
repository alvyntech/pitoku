import { initial } from './0001-initial'
import { draft } from './0002-draft'

/**
 * In order: the position is the database version. Only add to the end. From the first invited family on,
 * a migration that shipped in a version of the app never changes, because it does not run again for
 * anyone who already went through it.
 */
export const MIGRATIONS: readonly string[] = [initial, draft]
