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
  const textos = useTextos().settings.appearance
  const { aparencia, mudarAparencia } = useAparencia()
  const [guardou, setGuardou] = useState(true)

  const mudar = (mudanca: Partial<AppearancePreference>) => setGuardou(mudarAparencia(mudanca))

  return (
    <Card>
      <AppText variant="section" header>
        {textos.section}
      </AppText>
      {!guardou && <ErrorMessage text={textos.saveFailed} />}
      <OptionList
        label={textos.theme}
        options={THEMES.map((valor) => ({ value: valor, label: textos.themes[valor] }))}
        selected={aparencia.theme}
        onSelect={(tema) => mudar({ theme: tema })}
      />
      <OptionList
        label={textos.motion}
        options={MOTIONS.map((valor) => ({ value: valor, ...textos.motions[valor] }))}
        selected={aparencia.motion}
        onSelect={(movimento) => mudar({ motion: movimento })}
      />
      <AppText>{textos.textSize}</AppText>
      <AppText>{textos.noSoundOrNotices}</AppText>
    </Card>
  )
}
