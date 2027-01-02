import { useRouter } from 'expo-router'
import Download from 'lucide-react-native/icons/download'
import Trash from 'lucide-react-native/icons/trash-2'
import { useState } from 'react'
import { Alert } from 'react-native'

import { Button } from '@/design-system/Button'
import { Card } from '@/design-system/Card'
import { ErrorMessage } from '@/design-system/ErrorMessage'
import { AppText } from '@/design-system/AppText'
import { useEraseAll } from '@/features/database/DatabaseGate'
import { useTexts } from '@/features/region/RegionProvider'
import { StackScreen } from '@/features/navigation/StackScreen'
import { useProfile } from '@/features/profile/ProfileGate'

/** Erases only after two presses: the button on this screen and the one in the system prompt. */
export function EraseAllScreen() {
  const { nickname } = useProfile()
  const { erase } = useTexts()
  const router = useRouter()
  const eraseAll = useEraseAll()
  const [erasing, setErasing] = useState(false)
  const [startFailed, setStartFailed] = useState(false)

  async function start() {
    setErasing(true)
    try {
      // Goes back to the start before the screens go away, so that the next diary does not open
      // here.
      await eraseAll(() => router.dismissTo('/'))
    } catch {
      setStartFailed(true)
      setErasing(false)
    }
  }

  function confirm() {
    setStartFailed(false)
    Alert.alert(
      erase.confirm.title,
      erase.confirm.message(nickname),
      [
        { text: erase.keep, style: 'cancel' },
        { text: erase.erase, style: 'destructive', onPress: () => void start() },
      ],
      { cancelable: true },
    )
  }

  return (
    <StackScreen title={erase.title}>
      <AppText>{erase.whatGoes(nickname)}</AppText>
      <AppText>{erase.noWayBack}</AppText>
      <AppText>{erase.whatStays}</AppText>
      <Card>
        <AppText variant="section" header>
          {erase.backupFirst}
        </AppText>
        <AppText>{erase.backupExplanation}</AppText>
        <Button
          variant="secondary"
          icon={Download}
          label={erase.saveBackup}
          disabled={erasing}
          onPress={() => router.navigate('/save-backup')}
        />
      </Card>
      {startFailed && <ErrorMessage text={erase.startFailed} />}
      <Button
        variant="danger"
        icon={Trash}
        label={erasing ? erase.erasing : erase.erase}
        busy={erasing}
        onPress={confirm}
      />
    </StackScreen>
  )
}
