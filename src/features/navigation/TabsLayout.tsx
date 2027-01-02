import { NativeTabs } from 'expo-router/native-tabs'
import { DynamicColorIOS, Platform } from 'react-native'

import { COLORS, typography } from '@/design-system/tokens'
import { useColors } from '@/design-system/useColors'
import { useTexts } from '@/features/region/RegionProvider'
import { TABS } from './tabs'

/**
 * The bar of the system. It only goes from one tab to another: actions stay in the header. On another
 * tab, the Android Back button leads to Today before leaving the app.
 */
export function TabsLayout() {
  const { navigation } = useTexts()

  return (
    <NativeTabs backBehavior="initialRoute" {...useBarStyle()}>
      {TABS.map(({ route, name, sf, md }) => (
        <NativeTabs.Trigger key={route} name={route}>
          <NativeTabs.Trigger.Label>{navigation.tabs[name]}</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon sf={sf} md={md} />
        </NativeTabs.Trigger>
      ))}
    </NativeTabs>
  )
}

function useBarStyle() {
  const colors = useColors()

  // The rest comes from iOS. The glass turns light or dark with what passes behind it, and only a
  // dynamic color turns with it.
  if (Platform.OS === 'ios')
    return {
      tintColor: DynamicColorIOS({ light: COLORS.light.accent, dark: COLORS.dark.accent }),
    }

  // Without these, Android uses the colors of the person's wallpaper.
  const { fontFamily, fontWeight } = typography().tag
  return {
    backgroundColor: colors.card,
    tintColor: colors.accent,
    indicatorColor: colors.accentSubtle,
    rippleColor: colors.accentSubtle,
    iconColor: colors.textSecondary,
    labelStyle: { color: colors.textSecondary, fontFamily, fontWeight },
    labelVisibilityMode: 'labeled',
  } as const
}
