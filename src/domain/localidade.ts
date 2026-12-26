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

export type Fonte = {
  nome: string
  url: string
  /** O dia em que alguém leu a página, em AAAA-MM-DD. */
  consultadaEm: string
}

/** De onde veio um texto da ajuda. Nenhum aparece sem isto. */
export type Origem = {
  fonte: Fonte
  /** Onde está na fonte, como “art. 12”. */
  trecho?: string
}

/** Uma palavra que a família encontra nos papéis da escola. Nem toda tem sigla. */
export type TermoDaEscola = Origem & {
  sigla?: string
  nome: string
  explicacao: string
}

export type Canal = Origem & {
  nome: string
  explicacao: string
  /** Telefones e outros contatos, escritos para funcionar mesmo sem internet. */
  contatos?: readonly string[]
  /** Quando o canal atende pela internet. Pode ser o mesmo endereço da fonte. */
  site?: string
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
    termos: readonly TermoDaEscola[]
    canais: readonly Canal[]
    /** Todas as fontes citadas acima, na ordem em que aparecem na tela. */
    fontes: readonly Fonte[]
  }
}
