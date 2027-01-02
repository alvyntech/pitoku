import { useState } from 'react'
import { StyleSheet, View } from 'react-native'

import { UndoNotice } from '@/design-system/UndoNotice'
import { ErrorMessage } from '@/design-system/ErrorMessage'
import { SPACE } from '@/design-system/tokens'
import { useTexts } from '@/features/region/RegionProvider'

type Notice = { message: string; undo: () => Promise<void> }

/** Faz a ação e mostra o aviso, ou diz que não deu para guardar. */
export type Attempt = (action: () => Promise<void>, notice?: Notice) => Promise<void>

/** O rodapé do plano, um só para todas as seções: elas agem por `attempt`. */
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

  /** Tira o aviso de falha, que deixa de valer quando algo é guardado. Um Desfazer continua. */
  const clearFailure = () =>
    setCurrent((previous) =>
      previous.notice === 'failed' ? { ...previous, notice: null } : previous,
    )

  // A `key` faz o leitor de tela anunciar de novo quando a mensagem se repete.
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
