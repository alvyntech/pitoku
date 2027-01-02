import { Stack } from 'expo-router'

import { useTexts } from '@/features/region/RegionProvider'
import { useStackOptions } from './useStackOptions'

const FORM = { presentation: 'modal', headerLargeTitleEnabled: false } as const

/** The tabs and what opens over them. */
export function RootStack() {
  const { navigation } = useTexts()

  return (
    <Stack screenOptions={useStackOptions()}>
      {/* The title does not appear: VoiceOver reads it on the back button of what opens over the tabs. */}
      <Stack.Screen name="(tabs)" options={{ headerShown: false, title: navigation.back }} />
      <Stack.Screen name="new-entry" options={FORM} />
      <Stack.Screen name="entry/[id]/edit" options={FORM} />
      <Stack.Screen name="components" options={{ headerShown: false }} />
    </Stack>
  )
}
