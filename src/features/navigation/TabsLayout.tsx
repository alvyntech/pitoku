import { Tabs } from 'expo-router/js-tabs'

import { TABS } from './tabs'
import { TabBar } from './TabBar'

/** Em outra aba, o Voltar do Android leva a Hoje antes de sair do app. */
export function TabsLayout() {
  return (
    <Tabs
      backBehavior="firstRoute"
      screenOptions={{ headerShown: false }}
      tabBar={(bar) => <TabBar {...bar} />}
    >
      {TABS.map(({ route }) => (
        <Tabs.Screen key={route} name={route} />
      ))}
    </Tabs>
  )
}
