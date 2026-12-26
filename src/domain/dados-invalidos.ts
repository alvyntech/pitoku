/** Um campo não pode ser guardado. A mensagem nunca traz o que a família escreveu. */
export class DadosInvalidos extends Error {
  constructor(readonly campo: string) {
    super(`Dados inválidos: ${campo}`)
    this.name = 'DadosInvalidos'
  }
}
