import type { EstadoDoArquivo } from './abertura'

/** Todo banco SQLite sem cifra começa com estes 16 bytes. No SQLCipher, eles são o sal, aleatório. */
const INICIO_SEM_CIFRA = 'SQLite format 3\0'

export const TAMANHO_DO_INICIO = INICIO_SEM_CIFRA.length

/** Recebe os primeiros bytes do arquivo, ou `null` se ele não existe. */
export function estadoPeloInicio(inicio: Uint8Array | null): EstadoDoArquivo {
  // O SQLite cria o arquivo vazio ao abrir. Se o app fechou nessa hora, ainda não há diário.
  if (inicio === null || inicio.length === 0) return 'ausente'
  return String.fromCharCode(...inicio) === INICIO_SEM_CIFRA ? 'sem-cifra' : 'cifrado'
}
