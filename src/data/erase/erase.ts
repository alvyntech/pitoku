/**
 * A ordem de apagar tudo e como continuar se o app fechar no meio. Não importa Expo: o cofre e os
 * arquivos entram por parâmetro, para testar cada interrupção sem aparelho.
 *
 * Veja docs/adr/0009-apagar-tudo-com-marca.md.
 */

export interface EraseDeps {
  /** Guarda no aparelho que a família confirmou. É o que faz o app continuar na próxima abertura. */
  mark(): Promise<void>
  isMarked(): Promise<boolean>
  unmark(): Promise<void>
  /** Cada um pode rodar de novo quando já não há o que apagar. Se algo sobrar, rejeita. */
  closeDatabase(): Promise<void>
  eraseKey(): Promise<void>
  eraseDatabase(): Promise<void>
  eraseTempFiles(): Promise<void>
}

/**
 * Registra o pedido. Se rejeitar, nada foi apagado nem vai ser. Se resolver, não há volta: ou
 * `finishErase` acaba agora, ou o app acaba antes de abrir o próximo diário.
 */
export async function requestErase(deps: EraseDeps): Promise<void> {
  // Quem responde é a leitura: no iPhone, criar um arquivo pode falhar sem dar erro.
  await deps.mark().catch(() => undefined)
  if (!(await deps.isMarked())) throw new Error('O pedido de apagar não foi guardado')
}

/** `leftover`: a marca fica, e a próxima chamada tenta tudo de novo. */
export type EraseOutcome = 'not-requested' | 'erased' | 'leftover'

export async function finishErase(deps: EraseDeps): Promise<EraseOutcome> {
  if (!(await deps.isMarked())) return 'not-requested'

  let leftover = false
  // A chave sai antes do arquivo: a partir daí, o que ainda estiver no disco não abre mais.
  for (const step of ['closeDatabase', 'eraseKey', 'eraseDatabase', 'eraseTempFiles'] as const) {
    try {
      await deps[step]()
    } catch {
      // Um passo que falha não impede os outros. Quanto menos sobrar, melhor.
      leftover = true
    }
  }
  if (leftover) return 'leftover'

  await deps.unmark().catch(() => undefined)
  // Com a marca ainda no lugar, o próximo diário seria apagado na abertura seguinte.
  return (await deps.isMarked()) ? 'leftover' : 'erased'
}
