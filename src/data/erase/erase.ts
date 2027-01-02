/**
 * The order for erasing everything and how to continue if the app closes midway. It does not import Expo:
 * the secure store and the files come in as parameters, to test each interruption without a device.
 *
 * See docs/adr/0009-apagar-tudo-com-marca.md.
 */

export interface EraseDeps {
  /** Saves on the device that the family confirmed. This is what makes the app continue on the next opening. */
  mark(): Promise<void>
  isMarked(): Promise<boolean>
  unmark(): Promise<void>
  /** Each one can run again when there is nothing left to erase. If anything is left over, it rejects. */
  closeDatabase(): Promise<void>
  eraseKey(): Promise<void>
  eraseDatabase(): Promise<void>
  eraseTempFiles(): Promise<void>
}

/**
 * Records the request. If it rejects, nothing was erased and nothing will be. If it resolves, there is no
 * way back: either `finishErase` completes now, or the app completes it before opening the next diary.
 */
export async function requestErase(deps: EraseDeps): Promise<void> {
  // The read gives the answer: on iPhone, creating a file can fail without an error.
  await deps.mark().catch(() => undefined)
  if (!(await deps.isMarked())) throw new Error('The erase request was not saved')
}

/** `leftover`: the marker stays, and the next call tries everything again. */
export type EraseOutcome = 'not-requested' | 'erased' | 'leftover'

export async function finishErase(deps: EraseDeps): Promise<EraseOutcome> {
  if (!(await deps.isMarked())) return 'not-requested'

  let leftover = false
  // The key goes before the file: from then on, whatever is still on disk no longer opens.
  for (const step of ['closeDatabase', 'eraseKey', 'eraseDatabase', 'eraseTempFiles'] as const) {
    try {
      await deps[step]()
    } catch {
      // A step that fails does not stop the others. The less is left over, the better.
      leftover = true
    }
  }
  if (leftover) return 'leftover'

  await deps.unmark().catch(() => undefined)
  // With the marker still in place, the next diary would be erased on the following opening.
  return (await deps.isMarked()) ? 'leftover' : 'erased'
}
