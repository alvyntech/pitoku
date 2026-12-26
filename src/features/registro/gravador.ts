import type { Repositorios } from '@/data/repositorios'
import { temConteudo, type Rascunho } from '@/domain/rascunho'

/**
 * Guarda o rascunho a cada mudança, porque o sistema pode fechar o app sem avisar, como em uma
 * ligação. Uma escrita por vez: o que muda enquanto ela corre vira uma só, com o estado mais novo.
 */
export function criarGravador(rascunhos: Repositorios['rascunhos'], perfilId: string) {
  let pendente: Rascunho | null = null
  let gravando = false

  async function gravar() {
    if (gravando) return
    gravando = true
    while (pendente) {
      const rascunho: Rascunho = pendente
      pendente = null
      try {
        await (temConteudo(rascunho)
          ? rascunhos.guardar(perfilId, rascunho)
          : rascunhos.apagar(perfilId))
      } catch {
        // O texto continua na tela, e a próxima mudança tenta de novo.
      }
    }
    gravando = false
  }

  return {
    guardar(rascunho: Rascunho) {
      pendente = rascunho
      void gravar()
    },
    /** Esquece o que ainda não começou a gravar. Chame antes de guardar ou descartar o registro. */
    parar() {
      pendente = null
    },
  }
}
