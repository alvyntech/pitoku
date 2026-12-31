import { Stack, ThemeProvider } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useEffect } from 'react'

import { useReduzirMovimento } from '@/design-system/useReduzirMovimento'
import { useTemaDoFundo } from '@/features/abertura/useTemaDoFundo'
import { AparenciaProvider, useAparencia } from '@/features/aparencia/AparenciaProvider'
import { PortaDoBanco } from '@/features/banco/PortaDoBanco'
import { LocalidadeProvider } from '@/features/localidade/LocalidadeProvider'
import { PortaDoPerfil } from '@/features/perfil/PortaDoPerfil'
import { apagarPdfs } from '@/features/reuniao/pdf'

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
  const reduzirMovimento = useReduzirMovimento()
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
