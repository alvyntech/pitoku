import { useState } from 'react'
import { ScrollView, StyleSheet } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { canStartOver, type OpenFailure } from '@/data/database/opening'
import type { CheckedDiary } from '@/data/backup/diary'
import { Button } from '@/design-system/Button'
import { Sheet } from '@/design-system/Sheet'
import { AppText } from '@/design-system/AppText'
import { SPACE } from '@/design-system/tokens'
import { useColors } from '@/design-system/useColors'
import { RestoreSteps } from '@/features/backup/RestoreSteps'
import { useTexts } from '@/features/region/RegionProvider'
import { StartOver } from './StartOver'

interface Props {
  failure: OpenFailure
  /**
   * The previous diary was already erased, at the family’s request. The one that did not open is
   * the new one.
   */
  afterErase?: boolean
  /** A backup already checked, which goes in as soon as the new diary opens. */
  hasPendingBackup?: boolean
  retrying: boolean
  onRetry: () => void
  /**
   * Erases the diary that does not open and starts another one, with the backup or empty. Only
   * called after both confirmations. If it rejects, nothing was erased.
   */
  onStartOver: (backup: CheckedDiary | null) => Promise<void>
}

export function DatabaseUnavailableScreen({
  failure,
  afterErase = false,
  hasPendingBackup = false,
  retrying,
  onRetry,
  onStartOver,
}: Props) {
  const colors = useColors()
  const { database, navigation } = useTexts()
  const [sheet, setSheet] = useState<'backup' | 'startOver' | null>(null)
  const [startingOver, setStartingOver] = useState(false)
  const { title, paragraphs } = (afterErase ? database.failuresAfterErase : database.failures)[
    failure
  ]
  // If everything was already erased, there is nothing to replace: only the new diary still has to
  // open.
  const hasWayOut = canStartOver(failure) && !afterErase

  // If closed midway, the sheet would take with it the message that it did not work.
  const close = () => {
    if (!startingOver) setSheet(null)
  }

  async function startOver(backup: CheckedDiary | null) {
    setStartingOver(true)
    try {
      await onStartOver(backup)
    } finally {
      setStartingOver(false)
    }
  }

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <AppText variant="title" header>
          {title}
        </AppText>
        {paragraphs.map((paragraph) => (
          <AppText key={paragraph} color="textSecondary">
            {paragraph}
          </AppText>
        ))}
        {hasPendingBackup && <AppText>{database.pendingBackup}</AppText>}
        <Button
          label={retrying ? database.retrying : database.retry}
          busy={retrying}
          onPress={onRetry}
        />
        {hasWayOut && (
          <>
            <AppText variant="section" header>
              {database.ifItWontOpen}
            </AppText>
            <AppText color="textSecondary">{database.waysOut}</AppText>
            <Button
              variant="secondary"
              label={database.restoreBackup}
              disabled={retrying}
              onPress={() => setSheet('backup')}
            />
            <Button
              variant="secondary"
              label={database.startOver.title}
              disabled={retrying}
              onPress={() => setSheet('startOver')}
            />
          </>
        )}
      </ScrollView>
      {/* Sheets, because there are no routes here: they only exist with the diary open. */}
      <Sheet
        visible={hasWayOut && sheet === 'backup'}
        title={database.restoreBackup}
        closeText={navigation.close}
        onClose={close}
      >
        <RestoreSteps loadCurrent={async () => 'wont-open'} onReplace={startOver} />
      </Sheet>
      <Sheet
        visible={hasWayOut && sheet === 'startOver'}
        title={database.startOver.title}
        closeText={navigation.close}
        onClose={close}
      >
        <StartOver onConfirm={() => startOver(null)} />
      </Sheet>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'center', padding: SPACE.xl, gap: SPACE.m },
})
