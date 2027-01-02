// Os termos que mudam conforme o lugar da escola. O idioma da interface é outra coisa e fica em
// src/locales O conteúdo de cada lugar fica em src/localidades

export type Terms = {
  /** O nome do plano no lugar. É o que aparece nas frases do app. */
  plan: { acronym: string; name: string }
  /** Como o lugar identifica o plano em títulos, como “PEI / PAEE”. */
  planLabel: string
  /** Papéis da escola que mudam de nome. Nunca o nome de uma pessoa. */
  specialistTeacher: string
  supportStaff: string
}

export type Source = {
  name: string
  url: string
  /** O dia em que alguém leu a página, em AAAA-MM-DD. */
  readOn: string
}

/** De onde veio um texto da ajuda. Nenhum aparece sem isto. */
export type Citation = {
  source: Source
  /** Onde está na fonte, como “art. 12”. */
  excerpt?: string
}

/** Uma palavra que a família encontra nos papéis da escola. Nem toda tem sigla. */
export type SchoolTerm = Citation & {
  acronym?: string
  name: string
  explanation: string
}

export type PublicService = Citation & {
  name: string
  explanation: string
  /** Telefones e outros contatos, escritos para funcionar mesmo sem internet. */
  contacts?: readonly string[]
  /** Quando o canal atende pela internet. Pode ser o mesmo endereço da fonte. */
  site?: string
}

export type Region = {
  /** O valor guardado no perfil. Não muda depois de publicado. */
  code: string
  place: string
  terms: Terms
  /**
   * O perfil guarda a posição, e não o texto. Por isso todas as localidades têm a mesma quantidade
   * de anos, na mesma ordem.
   */
  grades: readonly string[]
  help: {
    terms: readonly SchoolTerm[]
    services: readonly PublicService[]
    /** Todas as fontes citadas acima, na ordem em que aparecem na tela. */
    sources: readonly Source[]
  }
}
