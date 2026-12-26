import { DadosInvalidos } from './dados-invalidos'

/** Um texto só com espaços conta como não informado. */
export function textoOuNulo(texto: string | null | undefined): string | null {
  return texto?.trim() || null
}

export function textoObrigatorio(texto: string, campo: string): string {
  const limpo = textoOuNulo(texto)
  if (limpo === null) throw new DadosInvalidos(campo)
  return limpo
}

/** O começo de um texto longo, sem partir a última palavra. */
export function trecho(texto: string, maximo: number): string {
  const letras = [...texto]
  if (letras.length <= maximo) return texto
  const comeco = letras.slice(0, maximo).join('')
  const ultimoEspaco = comeco.search(/\s\S*$/)
  return `${(ultimoEspaco > 0 ? comeco.slice(0, ultimoEspaco) : comeco).trimEnd()}…`
}
