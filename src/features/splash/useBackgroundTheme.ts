import { DefaultTheme } from 'expo-router'
import { setBackgroundColorAsync } from 'expo-system-ui'
import { useEffect } from 'react'
import { useColorScheme } from 'react-native'

import { COLORS } from '@/design-system/tokens'
import { BACKGROUND } from './background'

const themeOf = (mode: 'light' | 'dark') => {
  const { accent, text, separator } = COLORS[mode]
  const background = BACKGROUND[mode]
  return {
    ...DefaultTheme,
    dark: mode === 'dark',
    colors: {
      ...DefaultTheme.colors,
      background,
      primary: accent,
      // The header on Android. For the one on iPhone, see `useStackOptions`.
      card: background,
      text,
      border: separator,
    },
  }
}

const THEMES = { light: themeOf('light'), dark: themeOf('dark') }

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
