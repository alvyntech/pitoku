import { Tabs } from 'expo-router/js-tabs'

import { TABS } from './tabs'
import { TabBar } from './TabBar'

/** On another tab, the Android Back button leads to Today before leaving the app. */
export function TabsLayout() {
  return (
    <Tabs
      backBehavior="initialRoute"
      screenOptions={{ headerShown: false }}
      tabBar={(bar) => <TabBar {...bar} />}
    >
      {TABS.map(({ route }) => (
        <Tabs.Screen key={route} name={route} />
      ))}
    </Tabs>
  )
}
