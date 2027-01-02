import type { ReactNode } from 'react'

import { hostComponent } from './host-component'
import { Platform, View } from './react-native'
import { insets, SafeAreaInsetsContext } from './react-native-safe-area-context'

/** An estimate, without the space of the system below it: the real bar cannot be measured. */
const BAR_HEIGHT = { ios: 49, android: 80 }

const SystemTabBar = hostComponent('SystemTabBar')

/**
 * The room that the system bar leaves for a screen. On iPhone, the screen goes under the bar and learns
 * its height from the insets. On Android, it ends above the bar.
 */
export function InTab({ children }: { children: ReactNode }) {
  const overScreen = Platform.OS === 'ios'
  const height = BAR_HEIGHT[Platform.OS] + insets.bottom

  return (
    <SafeAreaInsetsContext value={overScreen ? { ...insets, bottom: height } : insets}>
      <View style={{ flex: 1 }}>
        <View style={{ flex: 1 }}>{children}</View>
        <SystemTabBar
          style={[{ height }, overScreen && { position: 'absolute', left: 0, right: 0, bottom: 0 }]}
        />
      </View>
    </SafeAreaInsetsContext>
  )
}
