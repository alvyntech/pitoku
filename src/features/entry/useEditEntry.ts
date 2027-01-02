import { useEffect, useRef, useState } from 'react'

import { dataFromEdit, editFromEntry, isReplyBeforeChat, type EntryEdit } from '@/domain/entry-edit'
import { isValidHours, usesField } from '@/domain/draft'
import { sameData, type Entry } from '@/domain/entry'
import { useRepositories } from '@/features/database/useRepositories'
import type { Problem } from './useDraft'

/** Nulo no `original` quando o registro não está mais no diário. */
type State = { original: Entry; edit: EntryEdit } | { original: null }

/**
 * O registro que está sendo corrigido. O diário só muda ao guardar: se o app fechar antes, o registro
 * continua como estava.
 */
export function useEditEntry(id: string) {
  const { entries } = useRepositories()
  const [state, setState] = useState<State | null>(null)
  const [loadFailed, setLoadFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [problem, setProblem] = useState<Problem | 'replyBeforeChat' | null>(null)
  const [saving, setSaving] = useState(false)
  const busy = useRef(false)

  useEffect(() => {
    let mounted = true
    entries.byId(id).then(
      (original) => {
        if (!mounted) return
        setLoadFailed(false)
        setState(original ? { original, edit: editFromEntry(original) } : { original })
      },
      () => mounted && setLoadFailed(true),
    )
    return () => {
      mounted = false
    }
  }, [entries, id, attempt])

  function change(changes: Partial<EntryEdit>) {
    if (busy.current) return
    setProblem(null)
    setState((current) =>
      current?.original ? { ...current, edit: { ...current.edit, ...changes } } : current,
    )
  }

  /** Diz se o registro mudou, ou nulo quando algo impediu. O motivo fica em `problem`. */
  async function save(): Promise<'changed' | 'same' | null> {
    // Dois toques seguidos não criam duas versões.
    if (!state?.original || busy.current) return null
    const { original, edit } = state
    if (usesField(edit, 'hoursOut') && !isValidHours(edit.hoursOut)) {
      setProblem('hours')
      return null
    }
    if (isReplyBeforeChat(edit)) {
      setProblem('replyBeforeChat')
      return null
    }
    busy.current = true
    setSaving(true)
    setProblem(null)
    let reason: Problem = 'saveFailed'
    try {
      if (
        edit.type === 'full_day' &&
        (await entries.hasFullDay(original.profileId, edit.date, id))
      ) {
        reason = 'alreadySaved'
      } else {
        const after = await entries.edit(id, dataFromEdit(edit))
        return sameData(original, after) ? 'same' : 'changed'
      }
    } catch {
      // Nada mudou no diário, e o que a pessoa escreveu continua na tela.
    }
    busy.current = false
    setSaving(false)
    setProblem(reason)
    return null
  }

  return {
    state,
    loadFailed: state === null && loadFailed,
    reload: () => setAttempt((previous) => previous + 1),
    problem,
    saving,
    change,
    save,
  }
}
