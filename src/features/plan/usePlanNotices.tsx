import { useState } from 'react'
import { StyleSheet, View } from 'react-native'

import { UndoNotice } from '@/design-system/UndoNotice'
import { ErrorMessage } from '@/design-system/ErrorMessage'
import { SPACE } from '@/design-system/tokens'
import { useTexts } from '@/features/region/RegionProvider'

type Notice = { message: string; undo: () => Promise<void> }

/** Runs the action and shows the notice, or says that it could not be saved. */
export type Attempt = (action: () => Promise<void>, notice?: Notice) => Promise<void>

/** The footer of the plan, a single one for all the sections: they act through `attempt`. */
export function usePlanNotices() {
  const { plan, navigation } = useTexts()
  const [current, setCurrent] = useState<{ turn: number; notice: Notice | 'failed' | null }>({
    turn: 0,
    notice: null,
  })
  const { turn, notice } = current

  const show = (next: Notice | 'failed' | null) =>
    setCurrent((previous) => ({ turn: previous.turn + 1, notice: next }))

  const attempt: Attempt = async (action, onDone) => {
    try {
      await action()
      show(onDone ?? null)
    } catch {
      show('failed')
    }
  }

  /** Removes the failure notice, which no longer applies once something is saved. An Undo stays. */
  const clearFailure = () =>
    setCurrent((previous) =>
      previous.notice === 'failed' ? { ...previous, notice: null } : previous,
    )

  // The `key` makes the screen reader announce again when the message repeats.
  const footer = notice && (
    <View key={turn} style={styles.footer}>
      {notice === 'failed' ? (
        <ErrorMessage text={plan.saveFailed} />
      ) : (
        <UndoNotice
          message={notice.message}
          undoText={plan.undo}
          onUndo={() => void attempt(notice.undo)}
          closeText={navigation.close}
          onClose={() => show(null)}
        />
      )}
    </View>
  )

  return { attempt, clearFailure, footer }
}

const styles = StyleSheet.create({
  footer: { paddingHorizontal: SPACE.l, paddingVertical: SPACE.s },
})
