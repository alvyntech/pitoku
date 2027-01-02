import type { Repositories } from '@/data/repositories'
import { hasAnyText, hasContent, type Draft } from '@/domain/draft'

/**
 * Guarda o rascunho a cada mudança, porque o sistema pode fechar o app sem avisar, como em uma
 * ligação. Uma escrita por vez: o que muda enquanto ela corre vira uma só, com o estado mais novo.
 */
export function createDraftWriter(drafts: Repositories['drafts'], profileId: string) {
  /** O que está na tela. Nulo quando não há nada a apagar ao sair. */
  let current: Draft | null = null
  let pending: Draft | null = null
  let writing = false

  async function write() {
    if (writing) return
    writing = true
    while (pending) {
      const draft: Draft = pending
      pending = null
      try {
        await (hasAnyText(draft) ? drafts.save(profileId, draft) : drafts.remove(profileId))
      } catch {
        // O texto continua na tela, e a próxima mudança tenta de novo.
      }
    }
    writing = false
  }

  return {
    /** O rascunho veio do banco: não há o que gravar. */
    recover(draft: Draft) {
      current = draft
    },
    save(draft: Draft) {
      current = draft
      pending = draft
      void write()
    },
    /** Esquece o que ainda não começou a gravar. Chame antes de guardar ou descartar o registro. */
    stop() {
      current = null
      pending = null
    },
    /**
     * A tela fechou. Se saiu sem pergunta, só restavam campos que o tipo não mostra: eles não
     * voltam depois como um rascunho que a pessoa não reconhece.
     */
    close() {
      if (!current || hasContent(current)) return
      pending = null
      // Se falhar, o rascunho aparece na próxima vez, e a pessoa pode descartar.
      void drafts.remove(profileId).catch(() => undefined)
    },
  }
}
