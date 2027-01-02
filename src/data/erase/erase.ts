/**
 * A ordem de apagar tudo e como continuar se o app fechar no meio. Não importa Expo: o cofre e os
 * arquivos entram por parâmetro, para testar cada interrupção sem aparelho.
 *
 * Veja docs/adr/0009-apagar-tudo-com-marca.md.
 */

export interface PartesDoApagamento {
  /** Guarda no aparelho que a família confirmou. É o que faz o app continuar na próxima abertura. */
  marcar(): Promise<void>
  marcado(): Promise<boolean>
  desmarcar(): Promise<void>
  /** Cada um pode rodar de novo quando já não há o que apagar. Se algo sobrar, rejeita. */
  fecharBanco(): Promise<void>
  apagarChave(): Promise<void>
  apagarBanco(): Promise<void>
  apagarTemporarios(): Promise<void>
}

/**
 * Registra o pedido. Se rejeitar, nada foi apagado nem vai ser. Se resolver, não há volta: ou
 * `terminarApagamento` acaba agora, ou o app acaba antes de abrir o próximo diário.
 */
export async function pedirApagamento(partes: PartesDoApagamento): Promise<void> {
  // Quem responde é a leitura: no iPhone, criar um arquivo pode falhar sem dar erro.
  await partes.marcar().catch(() => undefined)
  if (!(await partes.marcado())) throw new Error('O pedido de apagar não foi guardado')
}

/** `sobrou`: a marca fica, e a próxima chamada tenta tudo de novo. */
export type FimDoApagamento = 'sem-pedido' | 'apagou' | 'sobrou'

export async function terminarApagamento(partes: PartesDoApagamento): Promise<FimDoApagamento> {
  if (!(await partes.marcado())) return 'sem-pedido'

  let sobrou = false
  // A chave sai antes do arquivo: a partir daí, o que ainda estiver no disco não abre mais.
  for (const passo of ['fecharBanco', 'apagarChave', 'apagarBanco', 'apagarTemporarios'] as const) {
    try {
      await partes[passo]()
    } catch {
      // Um passo que falha não impede os outros. Quanto menos sobrar, melhor.
      sobrou = true
    }
  }
  if (sobrou) return 'sobrou'

  await partes.desmarcar().catch(() => undefined)
  // Com a marca ainda no lugar, o próximo diário seria apagado na abertura seguinte.
  return (await partes.marcado()) ? 'sobrou' : 'apagou'
}
