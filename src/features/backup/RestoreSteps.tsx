import FileDown from 'lucide-react-native/icons/file-down'
import { useState } from 'react'
import { Alert, View } from 'react-native'

import { openBackup } from '@/data/backup/backup'
import type { CheckedDiary } from '@/data/backup/diary'
import { parseHeader } from '@/data/backup/format'
import { openMemory } from '@/data/backup/memory'
import { Button } from '@/design-system/Button'
import { Card } from '@/design-system/Card'
import { ErrorMessage } from '@/design-system/ErrorMessage'
import { AppText } from '@/design-system/AppText'
import { SPACE } from '@/design-system/tokens'
import { useIosAnnouncement } from '@/design-system/useIosAnnouncement'
import { InvalidBackupError, type BackupFailure, type DiarySummary } from '@/domain/backup'
import { dateOf } from '@/domain/date'
import { useTexts } from '@/features/region/RegionProvider'
import { pickFile } from './files'
import { PasswordField } from './PasswordField'

/**
 * What is on the device. Null if there is no diary yet, and `wont-open` if there is one that the
 * app cannot read.
 */
type CurrentDiary = DiarySummary | 'wont-open' | null

type Stage =
  | { type: 'file' }
  | { type: 'password'; file: Uint8Array }
  | { type: 'check'; diary: CheckedDiary; current: CurrentDiary }

type Props = {
  loadCurrent: () => Promise<CurrentDiary>
  /** Puts the backup in place of what is on the device. If it rejects, nothing changed. */
  onReplace: (diary: CheckedDiary) => Promise<void>
}

/**
 * Brings a backup in three steps: pick the file, type the password and check. The diary on this
 * device only changes on the last press. It does not use the database, because the failure screen
 * also shows these steps.
 */
export function RestoreSteps({ loadCurrent, onReplace }: Props) {
  const { backup: texts, dates } = useTexts()
  const { restore, failures } = texts
  const [stage, setStage] = useState<Stage>({ type: 'file' })
  const [password, setPassword] = useState('')
  const [visible, setVisible] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<BackupFailure | 'load-failed' | 'replace-failed' | null>(null)
  useIosAnnouncement(stage.type === 'check' ? restore.check : undefined)

  async function attempt(fallback: 'load-failed' | 'replace-failed', action: () => Promise<void>) {
    setError(null)
    setBusy(true)
    try {
      await action()
    } catch (reason) {
      setError(reason instanceof InvalidBackupError ? reason.failure : fallback)
    }
    setBusy(false)
  }

  const select = () =>
    attempt('load-failed', async () => {
      const file = await pickFile()
      if (!file) return
      // Says at once that the file is not valid, before asking for the password.
      parseHeader(file)
      setPassword('')
      setStage({ type: 'password', file })
    })

  const open = (file: Uint8Array) =>
    attempt('load-failed', async () => {
      const diary = await openBackup(file, password, openMemory)
      setStage({ type: 'check', diary, current: await loadCurrent() })
      setPassword('')
    })

  const replace = (diary: CheckedDiary) => attempt('replace-failed', () => onReplace(diary))

  function confirmReplace(diary: CheckedDiary, leaves: DiarySummary | 'wont-open') {
    Alert.alert(
      restore.confirm.title,
      leaves === 'wont-open'
        ? restore.confirm.unopenable
        : restore.confirm.message(leaves.nickname),
      [
        { text: leaves === 'wont-open' ? restore.keepCurrent : restore.keep, style: 'cancel' },
        {
          text: restore.confirm.replace,
          style: 'destructive',
          onPress: () => void replace(diary),
        },
      ],
      { cancelable: true },
    )
  }

  const startOver = () => {
    setError(null)
    setPassword('')
    setStage({ type: 'file' })
  }

  const errorMessage = error && <ErrorMessage text={failures[error]} />

  if (stage.type === 'file') {
    return (
      <View style={{ gap: SPACE.l }}>
        <AppText>{restore.description}</AppText>
        {errorMessage}
        <Button label={restore.select} icon={FileDown} busy={busy} onPress={() => void select()} />
      </View>
    )
  }

  if (stage.type === 'password') {
    return (
      <View style={{ gap: SPACE.l }}>
        <PasswordField
          label={restore.password}
          value={password}
          onChange={(value) => {
            setPassword(value)
            setError(null)
          }}
          visible={visible}
          help={restore.passwordHelp}
        />
        <Button
          variant="text"
          label={visible ? texts.hidePassword : texts.showPassword}
          onPress={() => setVisible(!visible)}
        />
        {errorMessage}
        <Button
          label={busy ? restore.opening : restore.open}
          busy={busy}
          disabled={password === ''}
          onPress={() => void open(stage.file)}
        />
        <Button
          variant="secondary"
          label={restore.selectAnother}
          disabled={busy}
          onPress={startOver}
        />
      </View>
    )
  }

  const { diary, current } = stage
  return (
    <View style={{ gap: SPACE.l }}>
      <Card>
        <View accessibilityLiveRegion="polite">
          <AppText variant="section" header>
            {restore.check}
          </AppText>
        </View>
        <AppText>
          {restore.madeOn(dates.long(dateOf(new Date(diary.createdAt)), dateOf(new Date())))}
        </AppText>
        <AppText>{restore.summary(diary.summary)}</AppText>
      </Card>
      {current && (
        <Card>
          <AppText variant="section" header>
            {restore.onThisDevice}
          </AppText>
          <AppText>{current === 'wont-open' ? restore.wontOpen : restore.summary(current)}</AppText>
          <AppText>{current === 'wont-open' ? restore.leavesUnopened : restore.leaves}</AppText>
        </Card>
      )}
      {errorMessage}
      <Button
        variant={current ? 'danger' : 'primary'}
        label={busy ? restore.replacing : current ? restore.replace : restore.restore}
        busy={busy}
        onPress={() => (current ? confirmReplace(diary, current) : void replace(diary))}
      />
      <Button
        variant="secondary"
        label={current && current !== 'wont-open' ? restore.keep : restore.selectAnother}
        disabled={busy}
        onPress={startOver}
      />
    </View>
  )
}
