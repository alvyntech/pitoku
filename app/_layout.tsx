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

// Quem chega por um link direto, como pitoku://ajuda, também encontra as abas ao voltar.
export const unstable_settings = { anchor: '(abas)' }

export default function Layout() {
  return (
    <AppearanceProvider>
      <App />
    </AppearanceProvider>
  )
}

function App() {
  const { reloadAppearance: relerAparencia } = useAppearance()
  const reduzirMovimento = useReduceMotion()
  // O app pode ter fechado logo depois de compartilhar um resumo.
  useEffect(erasePdfs, [])

  return (
    <ThemeProvider value={useBackgroundTheme()}>
      <RegionProvider>
        <StatusBar style="auto" />
        <DatabaseGate onOpen={relerAparencia}>
          <ProfileGate>
            <Stack
              screenOptions={{
                headerShown: false,
                // A pilha nativa não consulta “reduzir movimento” por conta própria.
                animation: reduzirMovimento ? 'none' : undefined,
              }}
            >
              <Stack.Screen name="novo-registro" options={{ presentation: 'modal' }} />
              <Stack.Screen name="registro/[id]/editar" options={{ presentation: 'modal' }} />
            </Stack>
          </ProfileGate>
        </DatabaseGate>
      </RegionProvider>
    </ThemeProvider>
  )
}
