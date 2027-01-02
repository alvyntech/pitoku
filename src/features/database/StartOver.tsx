import Trash from 'lucide-react-native/icons/trash-2'
import { useState } from 'react'
import { Alert } from 'react-native'

import { Button } from '@/design-system/Button'
import { ErrorMessage } from '@/design-system/ErrorMessage'
import { AppText } from '@/design-system/AppText'
import { useTexts } from '@/features/region/RegionProvider'

/**
 * Explains what is lost. The diary is only erased after two presses: this button and the one in the
 * system prompt.
 */
export function StartOver({ onConfirm }: { onConfirm: () => Promise<void> }) {
  const { erase, database } = useTexts()
  const { startOver } = database
  const [erasing, setErasing] = useState(false)
  const [startFailed, setStartFailed] = useState(false)

  async function start() {
    setErasing(true)
    try {
      await onConfirm()
    } catch {
      setStartFailed(true)
    }
    setErasing(false)
  }

  function confirm() {
    setStartFailed(false)
    Alert.alert(
      startOver.confirm.title,
      startOver.confirm.message,
      [
        { text: startOver.confirm.keep, style: 'cancel' },
        { text: startOver.erase, style: 'destructive', onPress: () => void start() },
      ],
      { cancelable: true },
    )
  }

  return (
    <>
      <AppText>{startOver.whatGoes}</AppText>
      <AppText>{startOver.noWayBack}</AppText>
      <AppText>{startOver.withBackup}</AppText>
      {startFailed && <ErrorMessage text={erase.startFailed} />}
      <Button
        variant="danger"
        icon={Trash}
        label={erasing ? erase.erasing : startOver.erase}
        busy={erasing}
        onPress={confirm}
      />
    </>
  )
}
