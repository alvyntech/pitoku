import { useEffect, useRef, useState } from 'react'

import type { IsoDate } from '@/domain/date'
import { isValidHours, newDraft, usesField, entryFromDraft, type Draft } from '@/domain/draft'
import type { Entry, EntryType } from '@/domain/entry'
import { useRepositories } from '@/features/database/useRepositories'
import { useProfile } from '@/features/profile/ProfileGate'
import { createDraftWriter } from './draftWriter'

export type Problem = 'hours' | 'alreadySaved' | 'saveFailed'

/** `draft` is null until the type is chosen. */
type State = { draft: Draft | null; recovered: boolean }

/**
 * The entry being written: starts from what was left in the database or, without that, from the
 * requested type.
 */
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
        // The device clock may have gone back, and the calendar only goes up to today.
        const draft = { ...loaded, date: loaded.date < today ? loaded.date : today }
        draftWriter.recover(draft)
        setState({ draft, recovered: true })
      },
      // A failure is not “no draft”: an empty form would write over what already exists.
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
    // The recovered draft notice stays: removing it while typing would move everything around.
    setState({ draft: next, recovered: state?.recovered ?? false })
    draftWriter.save(next)
  }

  function selectType(selected: EntryType) {
    if (draft) change({ type: selected })
    else setState({ draft: newDraft(selected, date), recovered: false })
  }

  function discard() {
    draftWriter.stop()
    // If it fails, the draft appears next time, and the person can discard it again.
    void drafts.remove(profileId).catch(() => undefined)
  }

  function startAnother() {
    discard()
    setProblem(null)
    setState({ draft: type && newDraft(type, date), recovered: false })
  }

  /** Returns the entry, or null when something prevented it. The reason is in `problem`. */
  async function save(): Promise<Entry | null> {
    // Two quick presses do not save twice.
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
      // Nothing changed in the diary. The draft is saved again below.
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
