import { dateOf } from './date'
import { InvalidDataError } from './invalid-data'

// As regras da cópia cifrada. O formato do arquivo e a cifra ficam em src/data/backup

/** Quem tiver o arquivo pode tentar senhas à vontade. O tamanho é o que mais atrapalha. */
export const MIN_PASSWORD_LENGTH = 10

export type PasswordProblem = 'short' | 'mismatch'

/** Confere a senha de uma cópia nova. Ela é escrita duas vezes porque não há como recuperar. */
export function checkNewPassword(password: string, repeated: string): PasswordProblem | null {
  if ([...password].length < MIN_PASSWORD_LENGTH) return 'short'
  return password === repeated ? null : 'mismatch'
}

/**
 * A senha como ela entra na cifra. Um teclado pode escrever “ã” como uma letra só ou como “a” com o
 * til ao lado, e sem isto a mesma senha não abriria a cópia no outro aparelho.
 */
export function preparePassword(password: string): string {
  return password.normalize('NFKC')
}

/** Só a data: o nome do arquivo fica à vista e não pode trazer o apelido. */
export function backupFileName(now: Date): string {
  return `pitoku-${dateOf(now)}.pitoku`
}

export type BackupFailure =
  /** O arquivo não foi feito pelo Pitoku. */
  | 'not-a-backup'
  /** Falta o fim do arquivo. */
  | 'incomplete'
  /** Foi feita por uma versão mais nova do app, que esta não sabe ler. */
  | 'newer'
  /** A senha não abre, ou o arquivo foi alterado. A cifra não diz qual dos dois. */
  | 'wont-open'
  /** O que está no arquivo não forma um diário. */
  | 'damaged'

/** A mensagem nunca traz a senha nem o que está na cópia. */
export class InvalidBackupError extends Error {
  constructor(readonly failure: BackupFailure) {
    super(`Cópia inválida: ${failure}`)
    this.name = 'InvalidBackupError'
  }
}

/** O que a família vê para reconhecer um diário antes de trocar. */
export type DiarySummary = {
  nickname: string
  entries: number
  goals: number
  supports: number
}

/** O instante em que a cópia foi feita, em ISO 8601 e UTC. */
export function checkInstant(instant: unknown, field: string): string {
  if (typeof instant !== 'string' || Number.isNaN(Date.parse(instant))) {
    throw new InvalidDataError(field)
  }
  return instant
}
