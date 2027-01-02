import { DefaultTheme } from 'expo-router'
import { setBackgroundColorAsync } from 'expo-system-ui'
import { useEffect } from 'react'
import { useColorScheme } from 'react-native'

import { BACKGROUND } from './background'

const withBackground = (dark: boolean, background: string) => ({
  ...DefaultTheme,
  dark,
  colors: { ...DefaultTheme.colors, background },
})

const THEMES = {
  light: withBackground(false, BACKGROUND.light),
  dark: withBackground(true, BACKGROUND.dark),
}

// Paints the window and the navigation background with the splash color, so that no white is left
// behind the screens.
export function useBackgroundTheme() {
  const theme = useColorScheme() === 'dark' ? THEMES.dark : THEMES.light
  const background = theme.colors.background

  useEffect(() => {
    void setBackgroundColorAsync(background)
  }, [background])

  return theme
}
