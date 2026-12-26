import type { Repositorios } from '@/data/repositorios'
import { temAlgoEscrito, temConteudo, type Rascunho } from '@/domain/rascunho'

/**
 * Guarda o rascunho a cada mudança, porque o sistema pode fechar o app sem avisar, como em uma
 * ligação. Uma escrita por vez: o que muda enquanto ela corre vira uma só, com o estado mais novo.
 */
export function criarGravador(rascunhos: Repositorios['rascunhos'], perfilId: string) {
  /** O que está na tela. Nulo quando não há nada a apagar ao sair. */
  let atual: Rascunho | null = null
  let pendente: Rascunho | null = null
  let gravando = false

  async function gravar() {
    if (gravando) return
    gravando = true
    while (pendente) {
      const rascunho: Rascunho = pendente
      pendente = null
      try {
        await (temAlgoEscrito(rascunho)
          ? rascunhos.guardar(perfilId, rascunho)
          : rascunhos.apagar(perfilId))
      } catch {
        // O texto continua na tela, e a próxima mudança tenta de novo.
      }
    }
    gravando = false
  }

  return {
    /** O rascunho veio do banco: não há o que gravar. */
    recuperar(rascunho: Rascunho) {
      atual = rascunho
    },
    guardar(rascunho: Rascunho) {
      atual = rascunho
      pendente = rascunho
      void gravar()
    },
    /** Esquece o que ainda não começou a gravar. Chame antes de guardar ou descartar o registro. */
    parar() {
      atual = null
      pendente = null
    },
    /**
     * A tela fechou. Se saiu sem pergunta, só restavam campos que o tipo não mostra: eles não
     * voltam depois como um rascunho que a pessoa não reconhece.
     */
    fechar() {
      if (!atual || temConteudo(atual)) return
      pendente = null
      // Se falhar, o rascunho aparece na próxima vez, e a pessoa pode descartar.
      void rascunhos.apagar(perfilId).catch(() => undefined)
    },
  }
}
