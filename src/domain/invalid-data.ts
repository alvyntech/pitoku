/** Um campo não pode ser guardado. A mensagem nunca traz o que a família escreveu. */
export class InvalidDataError extends Error {
  constructor(readonly field: string) {
    super(`Dados inválidos: ${field}`)
    this.name = 'InvalidDataError'
  }
}
