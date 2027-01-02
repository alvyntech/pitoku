/** A field cannot be saved. The message never carries what the family wrote. */
export class InvalidDataError extends Error {
  constructor(readonly field: string) {
    super(`Invalid data: ${field}`)
    this.name = 'InvalidDataError'
  }
}
