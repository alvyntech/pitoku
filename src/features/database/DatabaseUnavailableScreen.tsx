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
  /** O diário de antes já foi apagado, a pedido da família. O que não abriu foi o novo. */
  afterErase?: boolean
  /** Uma cópia já conferida, que entra assim que o diário novo abrir. */
  hasPendingBackup?: boolean
  retrying: boolean
  onRetry: () => void
  /**
   * Apaga o diário que não abre e começa outro, com a cópia ou vazio. Só é chamada depois das duas
   * confirmações. Se rejeitar, nada foi apagado.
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
  // Se tudo já foi apagado, não há o que trocar: falta só o diário novo abrir.
  const hasWayOut = canStartOver(failure) && !afterErase

  // Fechada no meio, a folha levaria junto a mensagem de que não deu certo.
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
      {/* Folhas, porque aqui não há rotas: elas só existem com o diário aberto. */}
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
