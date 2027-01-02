import { useState } from 'react'

import { Card } from '@/design-system/Card'
import { OptionList } from '@/design-system/OptionList'
import { ErrorMessage } from '@/design-system/ErrorMessage'
import { AppText } from '@/design-system/AppText'
import { MOTIONS, THEMES, type AppearancePreference } from '@/domain/appearance'
import { useTextos } from '@/features/localidade/LocalidadeProvider'
import { useAparencia } from './AparenciaProvider'

/** Cada toque vale na hora, sem botão de guardar. */
export function CartaoDaAparencia() {
  const textos = useTextos().ajustes.aparencia
  const { aparencia, mudarAparencia } = useAparencia()
  const [guardou, setGuardou] = useState(true)

  const mudar = (mudanca: Partial<AppearancePreference>) => setGuardou(mudarAparencia(mudanca))

  return (
    <Card>
      <AppText variant="section" header>
        {textos.secao}
      </AppText>
      {!guardou && <ErrorMessage text={textos.naoGuardou} />}
      <OptionList
        label={textos.tema}
        options={THEMES.map((valor) => ({ value: valor, rotulo: textos.temas[valor] }))}
        selected={aparencia.theme}
        onSelect={(tema) => mudar({ theme: tema })}
      />
      <OptionList
        label={textos.movimento}
        options={MOTIONS.map((valor) => ({ value: valor, ...textos.movimentos[valor] }))}
        selected={aparencia.motion}
        onSelect={(movimento) => mudar({ motion: movimento })}
      />
      <AppText>{textos.letra}</AppText>
      <AppText>{textos.semSomNemAviso}</AppText>
    </Card>
  )
}
