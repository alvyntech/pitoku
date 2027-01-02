import { Stack, ThemeProvider } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useEffect } from 'react'

import { useReduceMotion } from '@/design-system/useReduceMotion'
import { useTemaDoFundo } from '@/features/splash/useBackgroundTheme'
import { AparenciaProvider, useAparencia } from '@/features/appearance/AppearanceProvider'
import { PortaDoBanco } from '@/features/database/DatabaseGate'
import { LocalidadeProvider } from '@/features/region/RegionProvider'
import { PortaDoPerfil } from '@/features/profile/ProfileGate'
import { apagarPdfs } from '@/features/meeting/pdf'

// Quem chega por um link direto, como pitoku://ajuda, também encontra as abas ao voltar.
export const unstable_settings = { anchor: '(abas)' }

export default function Layout() {
  return (
    <AparenciaProvider>
      <App />
    </AparenciaProvider>
  )
}

function App() {
  const { relerAparencia } = useAparencia()
  const reduzirMovimento = useReduceMotion()
  // O app pode ter fechado logo depois de compartilhar um resumo.
  useEffect(apagarPdfs, [])

  return (
    <ThemeProvider value={useTemaDoFundo()}>
      <LocalidadeProvider>
        <StatusBar style="auto" />
        <PortaDoBanco aoAbrir={relerAparencia}>
          <PortaDoPerfil>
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
          </PortaDoPerfil>
        </PortaDoBanco>
      </LocalidadeProvider>
    </ThemeProvider>
  )
}
