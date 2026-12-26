// Os termos que mudam conforme o lugar da escola. O idioma da interface é outra coisa e fica em
// src/locales/. O conteúdo de cada lugar fica em src/localidades/.

export type Termos = {
  /** O nome do plano no lugar. É o que aparece nas frases do app. */
  plano: { sigla: string; nome: string }
  /** Como o lugar identifica o plano em títulos, como “PEI / PAEE”. */
  rotuloDoPlano: string
  /** Papéis da escola que mudam de nome. Nunca o nome de uma pessoa. */
  professorEspecializado: string
  profissionalDeApoio: string
}

export type Sigla = {
  sigla: string
  nome: string
  explicacao: string
}

export type Fonte = {
  nome: string
  url: string
  /** AAAA-MM-DD */
  consultadaEm: string
}

export type Localidade = {
  /** O valor guardado no perfil. Não muda depois de publicado. */
  codigo: string
  lugar: string
  termos: Termos
  /**
   * O perfil guarda a posição, e não o texto. Por isso todas as localidades têm a mesma quantidade
   * de anos, na mesma ordem.
   */
  anosEscolares: readonly string[]
  ajuda: {
    siglas: readonly Sigla[]
    fontes: readonly Fonte[]
  }
}
