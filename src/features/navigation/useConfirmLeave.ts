import { usePreventRemove } from 'expo-router'
import { useState } from 'react'
import { Alert } from 'react-native'

import { useTexts } from '@/features/region/RegionProvider'

/**
 * Asks before discarding what the person wrote. Use it directly when the form is in a sheet, which
 * closes without changing screens. On a screen, use `useConfirmLeave`.
 */
export function useAskBeforeLeaving() {
  const { navigation } = useTexts()
  const { title, message, stay, leave } = navigation.leaveWithoutSaving

  return (onLeave: () => void) =>
    Alert.alert(
      title,
      message,
      [
        { text: stay, style: 'cancel' },
        { text: leave, style: 'destructive', onPress: onLeave },
      ],
      { cancelable: true },
    )
}

/**
 * While `hasUnsavedText` is true, every way of closing the screen asks first: the back button, the
 * Android Back button and the iPhone gesture. The screen must be stacked over the tabs.
 *
 * `onDiscard` runs when the person chooses to leave without saving.
 *
 * Returns `allowLeave`: call it after saving and before navigating.
 */
export function useConfirmLeave(hasUnsavedText: boolean, onDiscard?: () => void) {
  const ask = useAskBeforeLeaving()
  const [allowed, setAllowed] = useState(false)

  const turnOff = usePreventRemove(hasUnsavedText && !allowed, ({ repeat }) =>
    ask(() => {
      setAllowed(true)
      onDiscard?.()
      repeat()
    }),
  )

  return () => {
    setAllowed(true)
    turnOff()
  }
}
