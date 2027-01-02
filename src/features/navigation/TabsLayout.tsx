import { Tabs } from 'expo-router/js-tabs'

import { ABAS } from './tabs'
import { BarraDeAbas } from './TabBar'

/** Em outra aba, o Voltar do Android leva a Hoje antes de sair do app. */
export function LayoutDasAbas() {
  return (
    <Tabs
      backBehavior="firstRoute"
      screenOptions={{ headerShown: false }}
      tabBar={(barra) => <BarraDeAbas {...barra} />}
    >
      {ABAS.map(({ rota }) => (
        <Tabs.Screen key={rota} name={rota} />
      ))}
    </Tabs>
  )
}
