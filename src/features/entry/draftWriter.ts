import type { Repositories } from '@/data/repositories'
import { hasAnyText, hasContent, type Draft } from '@/domain/draft'

/**
 * Saves the draft on every change, because the system can close the app without warning, as during
 * a call. One write at a time: whatever changes while it runs becomes a single write, with the
 * newest state.
 */
export function createDraftWriter(drafts: Repositories['drafts'], profileId: string) {
  /** What is on the screen. Null when there is nothing to delete on leaving. */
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
        // The text stays on the screen, and the next change tries again.
      }
    }
    writing = false
  }

  return {
    /** The draft came from the database: there is nothing to write. */
    recover(draft: Draft) {
      current = draft
    },
    save(draft: Draft) {
      current = draft
      pending = draft
      void write()
    },
    /** Forgets what has not started to be written yet. Call it before saving or discarding the entry. */
    stop() {
      current = null
      pending = null
    },
    /**
     * The screen closed. If it left without a question, only fields that the type does not show
     * remained: they must not come back later as a draft that the person does not recognize.
     */
    close() {
      if (!current || hasContent(current)) return
      pending = null
      // If it fails, the draft appears next time, and the person can discard it.
      void drafts.remove(profileId).catch(() => undefined)
    },
  }
}
