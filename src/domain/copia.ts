import { DadosInvalidos } from './dados-invalidos'

// As regras da cópia cifrada. O formato do arquivo e a cifra ficam em src/data/copia/.

/** Quem tiver o arquivo pode tentar senhas à vontade. O tamanho é o que mais atrapalha. */
export const TAMANHO_MINIMO_DA_SENHA = 10

export type ProblemaDaSenha = 'curta' | 'diferente'

/** Confere a senha de uma cópia nova. Ela é escrita duas vezes porque não há como recuperar. */
export function conferirSenhaNova(senha: string, repetida: string): ProblemaDaSenha | null {
  if ([...senha].length < TAMANHO_MINIMO_DA_SENHA) return 'curta'
  return senha === repetida ? null : 'diferente'
}

/**
 * A senha como ela entra na cifra. Um teclado pode escrever “ã” como uma letra só ou como “a” com o
 * til ao lado, e sem isto a mesma senha não abriria a cópia no outro aparelho.
 */
export function prepararSenha(senha: string): string {
  return senha.normalize('NFKC')
}

/** Só a data: o nome do arquivo fica à vista e não pode trazer o apelido. */
export function nomeDaCopia(agora: Date): string {
  const dois = (n: number) => String(n).padStart(2, '0')
  return `pitoku-${agora.getFullYear()}-${dois(agora.getMonth() + 1)}-${dois(agora.getDate())}.pitoku`
}

export type FalhaDaCopia =
  /** O arquivo não foi feito pelo Pitoku. */
  | 'nao-e-copia'
  /** Falta o fim do arquivo. */
  | 'incompleta'
  /** Foi feita por uma versão mais nova do app, que esta não sabe ler. */
  | 'mais-nova'
  /** A senha não abre, ou o arquivo foi alterado. A cifra não diz qual dos dois. */
  | 'nao-abre'
  /** O que está no arquivo não forma um diário. */
  | 'danificada'

/** A mensagem nunca traz a senha nem o que está na cópia. */
export class CopiaInvalida extends Error {
  constructor(readonly falha: FalhaDaCopia) {
    super(`Cópia inválida: ${falha}`)
    this.name = 'CopiaInvalida'
  }
}

/** O que a família vê para reconhecer um diário antes de trocar. */
export type ResumoDoDiario = {
  apelido: string
  registros: number
  metas: number
  apoios: number
}

/** O instante em que a cópia foi feita, em ISO 8601 e UTC. */
export function conferirInstante(instante: unknown, campo: string): string {
  if (typeof instante !== 'string' || Number.isNaN(Date.parse(instante))) {
    throw new DadosInvalidos(campo)
  }
  return instante
}
