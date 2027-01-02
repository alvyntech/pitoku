import { DefaultTheme } from 'expo-router'
import { setBackgroundColorAsync } from 'expo-system-ui'
import { useEffect } from 'react'
import { useColorScheme } from 'react-native'

import { FUNDO } from './background'

const comFundo = (dark: boolean, background: string) => ({
  ...DefaultTheme,
  dark,
  colors: { ...DefaultTheme.colors, background },
})

const TEMAS = {
  claro: comFundo(false, FUNDO.claro),
  escuro: comFundo(true, FUNDO.escuro),
}

// Pinta a janela e o fundo da navegação com a cor da abertura, para não sobrar branco por trás das telas.
export function useTemaDoFundo() {
  const tema = useColorScheme() === 'dark' ? TEMAS.escuro : TEMAS.claro
  const fundo = tema.colors.background

  useEffect(() => {
    void setBackgroundColorAsync(fundo)
  }, [fundo])

  return tema
}
