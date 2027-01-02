import { ThemeProvider } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useEffect } from 'react'

import { useBackgroundTheme } from '@/features/splash/useBackgroundTheme'
import { AppearanceProvider, useAppearance } from '@/features/appearance/AppearanceProvider'
import { DatabaseGate } from '@/features/database/DatabaseGate'
import { RootStack } from '@/features/navigation/RootStack'
import { RegionProvider } from '@/features/region/RegionProvider'
import { ProfileGate } from '@/features/profile/ProfileGate'
import { erasePdfs } from '@/features/meeting/pdf'

// Anyone who arrives by a direct link, such as pitoku://new-entry, also finds the tabs when going back.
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
  // The app may have closed right after sharing a summary.
  useEffect(erasePdfs, [])

  return (
    <ThemeProvider value={useBackgroundTheme()}>
      <RegionProvider>
        <StatusBar style="auto" />
        <DatabaseGate onOpen={reloadAppearance}>
          <ProfileGate>
            <RootStack />
          </ProfileGate>
        </DatabaseGate>
      </RegionProvider>
    </ThemeProvider>
  )
}
