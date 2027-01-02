import { useState } from 'react'

import { Sheet } from '@/design-system/Sheet'
import type { ProfileData } from '@/domain/profile'
import { TelaBoasVindas } from '@/features/onboarding/OnboardingScreen'
import { useTextos } from '@/features/region/RegionProvider'
import { TrazerCopia, useAvisoDeRestaurada } from './RestoreBackup'

type Props = {
  aoCriar: (dados: ProfileData) => Promise<void>
  aoRestaurar: () => void
}

/** As boas-vindas, com o caminho de quem trocou de aparelho. Uma folha, porque aqui não há rotas. */
export function BoasVindasComCopia({ aoCriar, aoRestaurar }: Props) {
  const { backup: copia, navigation: navegacao } = useTextos()
  const [trazendo, setTrazendo] = useState(false)
  const avisar = useAvisoDeRestaurada()

  return (
    <>
      <TelaBoasVindas aoCriar={aoCriar} aoTrazerCopia={() => setTrazendo(true)} />
      <Sheet
        visible={trazendo}
        title={copia.restore.title}
        closeText={navegacao.close}
        onClose={() => setTrazendo(false)}
      >
        <TrazerCopia
          aoRestaurar={() => {
            aoRestaurar()
            avisar()
          }}
        />
      </Sheet>
    </>
  )
}
