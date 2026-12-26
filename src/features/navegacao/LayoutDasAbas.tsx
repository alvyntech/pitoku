import { Tabs } from 'expo-router/js-tabs'

import { ABAS } from './abas'
import { BarraDeAbas } from './BarraDeAbas'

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
