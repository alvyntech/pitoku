import FolderDown from 'lucide-react-native/icons/folder-down'
import KeyRound from 'lucide-react-native/icons/key-round'
import Share from 'lucide-react-native/icons/share-2'
import Smartphone from 'lucide-react-native/icons/smartphone'
import { useState } from 'react'
import { Platform, View } from 'react-native'

import { createBackup } from '@/data/backup/backup'
import { Button } from '@/design-system/Button'
import { Card } from '@/design-system/Card'
import { ErrorMessage } from '@/design-system/ErrorMessage'
import { AppText } from '@/design-system/AppText'
import { useIosAnnouncement } from '@/design-system/useIosAnnouncement'
import { checkNewPassword, backupFileName, type PasswordProblem } from '@/domain/backup'
import { useDatabase } from '@/features/database/DatabaseGate'
import { useTexts } from '@/features/region/RegionProvider'
import { StackScreen } from '@/features/navigation/StackScreen'
import { useConfirmLeave } from '@/features/navigation/useConfirmLeave'
import { share, saveToFolder } from './files'
import { Notice } from './Notice'
import { PasswordField } from './PasswordField'

type Backup = { bytes: Uint8Array; name: string }
type Status = 'idle' | 'creating' | 'delivering' | 'create-failed' | 'deliver-failed'

export function SaveBackupScreen() {
  const database = useDatabase()
  const { backup: texts } = useTexts()
  const { save } = texts
  const [password, setPassword] = useState('')
  const [repeated, setRepeated] = useState('')
  const [visible, setVisible] = useState(false)
  const [problem, setProblem] = useState<PasswordProblem | null>(null)
  const [status, setStatus] = useState<Status>('idle')
  const [backup, setBackup] = useState<Backup | null>(null)
  // Compartilhar ou desistir depois não desfaz o que já está na pasta.
  const [saved, setSaved] = useState(false)
  useConfirmLeave(password !== '' || repeated !== '')
  const message = saved ? save.saved : backup ? save.ready : undefined
  useIosAnnouncement(message)

  async function create() {
    const found = checkNewPassword(password, repeated)
    setProblem(found)
    if (found) return
    setStatus('creating')
    try {
      const now = new Date()
      setBackup({ bytes: await createBackup(database, password, now), name: backupFileName(now) })
      setPassword('')
      setRepeated('')
      setStatus('idle')
    } catch {
      setStatus('create-failed')
    }
  }

  async function deliver(action: () => Promise<void>) {
    setStatus('delivering')
    try {
      await action()
      setStatus('idle')
    } catch {
      setStatus('deliver-failed')
    }
  }

  if (backup) {
    const delivering = status === 'delivering'
    return (
      <StackScreen title={save.title}>
        <Card>
          <View accessibilityLiveRegion="polite">
            <AppText variant="section">{message}</AppText>
          </View>
          {!saved && <AppText>{save.whereToSave}</AppText>}
          <AppText variant="caption" color="textSecondary">
            {backup.name}
          </AppText>
          {status === 'deliver-failed' && <ErrorMessage text={save.deliverFailed} />}
          {/* No Android, a folha de compartilhamento pode não ter onde salvar sem internet. */}
          {Platform.OS === 'android' && (
            <Button
              label={save.saveToFolder}
              icon={FolderDown}
              busy={delivering}
              onPress={() =>
                void deliver(async () => {
                  if (await saveToFolder(backup.bytes, backup.name)) setSaved(true)
                })
              }
            />
          )}
          <Button
            variant={Platform.OS === 'android' ? 'secondary' : 'primary'}
            label={Platform.OS === 'android' ? save.share : save.shareOrSave}
            icon={Share}
            busy={delivering}
            onPress={() => void deliver(() => share(backup.bytes, backup.name))}
          />
        </Card>
      </StackScreen>
    )
  }

  const creating = status === 'creating'
  return (
    <StackScreen title={save.title}>
      <AppText>{save.description}</AppText>
      <Card>
        <Notice icon={KeyRound} text={save.noRecovery} />
        <Notice icon={Smartphone} text={save.offDevice} />
      </Card>

      <PasswordField
        label={save.password}
        value={password}
        onChange={(value) => {
          setPassword(value)
          setProblem(null)
        }}
        visible={visible}
        help={save.passwordHelp}
        error={problem === 'short' ? save.passwordTooShort : undefined}
      />
      <PasswordField
        label={save.repeat}
        value={repeated}
        onChange={(value) => {
          setRepeated(value)
          setProblem(null)
        }}
        visible={visible}
        error={problem === 'mismatch' ? save.passwordMismatch : undefined}
      />
      <Button
        variant="text"
        label={visible ? texts.hidePassword : texts.showPassword}
        onPress={() => setVisible(!visible)}
      />

      {status === 'create-failed' && <ErrorMessage text={save.createFailed} />}
      <Button
        label={creating ? save.creating : save.create}
        busy={creating}
        onPress={() => void create()}
      />
    </StackScreen>
  )
}
