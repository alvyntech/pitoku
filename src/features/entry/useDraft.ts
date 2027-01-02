import { useEffect, useRef, useState } from 'react'

import type { IsoDate } from '@/domain/date'
import { isValidHours, newDraft, usesField, entryFromDraft, type Draft } from '@/domain/draft'
import type { Entry, EntryType } from '@/domain/entry'
import { useRepositories } from '@/features/database/useRepositories'
import { useProfile } from '@/features/profile/ProfileGate'
import { createDraftWriter } from './draftWriter'

export type Problem = 'hours' | 'alreadySaved' | 'saveFailed'

/** `draft` é nulo enquanto falta escolher o tipo. */
type State = { draft: Draft | null; recovered: boolean }

/** O registro que está sendo escrito: começa do que ficou no banco ou, sem isso, do tipo pedido. */
export function useDraft(type: EntryType | null, date: IsoDate, today: IsoDate) {
  const { id: profileId } = useProfile()
  const { drafts, entries } = useRepositories()
  const [draftWriter] = useState(() => createDraftWriter(drafts, profileId))
  const [state, setState] = useState<State | null>(null)
  const [problem, setProblem] = useState<Problem | null>(null)
  const [saving, setSaving] = useState(false)
  const [loadFailed, setLoadFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const busy = useRef(false)
  const draft = state?.draft ?? null

  useEffect(() => {
    let mounted = true
    drafts.load(profileId).then(
      (loaded) => {
        if (!mounted) return
        setLoadFailed(false)
        if (!loaded) {
          return setState({ draft: type && newDraft(type, date), recovered: false })
        }
        // O relógio do aparelho pode ter voltado, e o calendário só vai até hoje.
        const draft = { ...loaded, date: loaded.date < today ? loaded.date : today }
        draftWriter.recover(draft)
        setState({ draft, recovered: true })
      },
      // Uma falha não é “sem rascunho”: um formulário vazio gravaria por cima do que já existe.
      () => mounted && setLoadFailed(true),
    )
    return () => {
      mounted = false
    }
  }, [drafts, draftWriter, profileId, type, date, today, attempt])

  useEffect(() => () => draftWriter.close(), [draftWriter])

  function change(changes: Partial<Draft>) {
    if (!draft || busy.current) return
    const next = { ...draft, ...changes }
    setProblem(null)
    // O aviso de rascunho recuperado continua: sumir ao digitar mudaria tudo de lugar.
    setState({ draft: next, recovered: state?.recovered ?? false })
    draftWriter.save(next)
  }

  function selectType(selected: EntryType) {
    if (draft) change({ type: selected })
    else setState({ draft: newDraft(selected, date), recovered: false })
  }

  function discard() {
    draftWriter.stop()
    // Se falhar, o rascunho aparece na próxima vez, e a pessoa pode descartar de novo.
    void drafts.remove(profileId).catch(() => undefined)
  }

  function startAnother() {
    discard()
    setProblem(null)
    setState({ draft: type && newDraft(type, date), recovered: false })
  }

  /** Devolve o registro, ou nulo quando algo impediu. O motivo fica em `problem`. */
  async function save(): Promise<Entry | null> {
    // Dois toques seguidos não guardam duas vezes.
    if (!draft || busy.current) return null
    if (usesField(draft, 'hoursOut') && !isValidHours(draft.hoursOut)) {
      setProblem('hours')
      return null
    }
    busy.current = true
    setSaving(true)
    setProblem(null)
    let reason: Problem = 'saveFailed'
    try {
      if (draft.type === 'full_day' && (await entries.hasFullDay(profileId, draft.date))) {
        reason = 'alreadySaved'
      } else {
        draftWriter.stop()
        const next = entryFromDraft(draft)
        return await entries.create(profileId, next, { fromDraft: true })
      }
    } catch {
      // Nada mudou no diário. O rascunho volta a ser gravado abaixo.
    }
    busy.current = false
    setSaving(false)
    setProblem(reason)
    draftWriter.save(draft)
    return null
  }

  return {
    loading: state === null,
    loadFailed: state === null && loadFailed,
    reload: () => setAttempt((previous) => previous + 1),
    draft,
    recovered: state?.recovered ?? false,
    problem,
    saving,
    change,
    selectType,
    discard,
    startAnother,
    save,
  }
}
