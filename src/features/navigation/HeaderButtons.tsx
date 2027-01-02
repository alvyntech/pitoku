import { Stack } from 'expo-router'
import type { LucideIcon } from 'lucide-react-native'
import type { ComponentProps } from 'react'
import { Platform, StyleSheet, View } from 'react-native'

import { IconButton } from '@/design-system/IconButton'
import { SPACE, type Color } from '@/design-system/tokens'
import { useColors } from '@/design-system/useColors'

export type HeaderButton = {
  /** The only name the button has, because it shows just an icon. */
  label: string
  /** The SF Symbol, for iPhone. */
  symbol: ComponentProps<typeof Stack.Toolbar.Button>['icon']
  /** For Android. */
  icon: LucideIcon
  onPress: () => void
  /** `on` is for what stays turned on, such as a filter. Say it in the `label` too. */
  look?: 'on' | 'prominent'
}

const ANDROID_LOOKS = {
  on: { color: 'accent', background: 'accentSubtle' },
  prominent: { color: 'textOnAction', background: 'action', pressedColor: 'actionPressed' },
} satisfies Record<string, { color: Color; background: Color; pressedColor?: Color }>

type Props = { side: 'left' | 'right'; buttons: HeaderButton[] }

/** One side of the header. Use it once per side: the system only keeps the last one. */
export function HeaderButtons({ side, buttons }: Props) {
  const colors = useColors()

  if (Platform.OS === 'ios')
    return (
      <Stack.Toolbar placement={side}>
        {/* The toolbar only reads its own buttons, and ignores a component around them. */}
        {buttons.map(({ label, symbol, onPress, look }) => (
          <Stack.Toolbar.Button
            key={label}
            icon={symbol}
            accessibilityLabel={label}
            onPress={onPress}
            selected={look === 'on'}
            {...(look === 'prominent' && {
              variant: 'prominent',
              separateBackground: true,
              // Before iOS 26 there is no background, and this is the color of the icon.
              tintColor: colors.toggle,
            })}
          />
        ))}
      </Stack.Toolbar>
    )

  return (
    <Stack.Toolbar placement={side} asChild>
      <View style={styles.buttons}>
        {buttons.map(({ label, icon, onPress, look }) => (
          <IconButton
            key={label}
            label={label}
            icon={icon}
            onPress={onPress}
            {...(look && ANDROID_LOOKS[look])}
          />
        ))}
      </View>
    </Stack.Toolbar>
  )
}

const styles = StyleSheet.create({ buttons: { flexDirection: 'row', gap: SPACE.xs } })
