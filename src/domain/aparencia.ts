export const TEMAS = ['sistema', 'claro', 'escuro'] as const
export type Tema = (typeof TEMAS)[number]

/** Só dá para pedir menos movimento que o aparelho, e nunca mais. */
export const MOVIMENTOS = ['sistema', 'reduzido'] as const
export type Movimento = (typeof MOVIMENTOS)[number]

/** Como a pessoa prefere ver o app. Não diz nada do estudante nem do diário. */
export type Aparencia = { tema: Tema; movimento: Movimento }

export const APARENCIA_PADRAO: Aparencia = { tema: 'sistema', movimento: 'sistema' }

/** Aproveita o que der do que estava guardado. O que faltar ou não existir segue o aparelho. */
export function aparenciaDe(guardado: unknown): Aparencia {
  const { tema, movimento } = Object(guardado) as Record<string, unknown>
  return {
    tema: TEMAS.find((opcao) => opcao === tema) ?? APARENCIA_PADRAO.tema,
    movimento: MOVIMENTOS.find((opcao) => opcao === movimento) ?? APARENCIA_PADRAO.movimento,
  }
}
