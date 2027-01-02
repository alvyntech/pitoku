import { Stack, ThemeProvider } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useEffect } from 'react'

import { useReduceMotion } from '@/design-system/useReduceMotion'
import { useBackgroundTheme } from '@/features/splash/useBackgroundTheme'
import { AppearanceProvider, useAppearance } from '@/features/appearance/AppearanceProvider'
import { DatabaseGate } from '@/features/database/DatabaseGate'
import { RegionProvider } from '@/features/region/RegionProvider'
import { ProfileGate } from '@/features/profile/ProfileGate'
import { erasePdfs } from '@/features/meeting/pdf'

// Anyone who arrives by a direct link, such as pitoku://help, also finds the tabs when going back.
export const unstable_settings = { anchor: '(tabs)' }

export default function Layout() {
  return (
    <AppearanceProvider>
      <App />
    </AppearanceProvider>
  )
}

function App() {
  const { reloadAppearance } = useAppearance()
  const reduceMotion = useReduceMotion()
  // The app may have closed right after sharing a summary.
  useEffect(erasePdfs, [])

  return (
    <ThemeProvider value={useBackgroundTheme()}>
      <RegionProvider>
        <StatusBar style="auto" />
        <DatabaseGate onOpen={reloadAppearance}>
          <ProfileGate>
            <Stack
              screenOptions={{
                headerShown: false,
                // The native stack does not check “reduce motion” on its own.
                animation: reduceMotion ? 'none' : undefined,
              }}
            >
              <Stack.Screen name="new-entry" options={{ presentation: 'modal' }} />
              <Stack.Screen name="entry/[id]/edit" options={{ presentation: 'modal' }} />
            </Stack>
          </ProfileGate>
        </DatabaseGate>
      </RegionProvider>
    </ThemeProvider>
  )
}
