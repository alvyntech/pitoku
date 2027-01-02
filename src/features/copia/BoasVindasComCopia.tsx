import { useState } from 'react'

import { FolhaInferior } from '@/design-system/FolhaInferior'
import type { DadosDoPerfil } from '@/domain/profile'
import { TelaBoasVindas } from '@/features/boas-vindas/TelaBoasVindas'
import { useTextos } from '@/features/localidade/LocalidadeProvider'
import { TrazerCopia, useAvisoDeRestaurada } from './TrazerCopia'

type Props = {
  aoCriar: (dados: DadosDoPerfil) => Promise<void>
  aoRestaurar: () => void
}

/** As boas-vindas, com o caminho de quem trocou de aparelho. Uma folha, porque aqui não há rotas. */
export function BoasVindasComCopia({ aoCriar, aoRestaurar }: Props) {
  const { copia, navegacao } = useTextos()
  const [trazendo, setTrazendo] = useState(false)
  const avisar = useAvisoDeRestaurada()

  return (
    <>
      <TelaBoasVindas aoCriar={aoCriar} aoTrazerCopia={() => setTrazendo(true)} />
      <FolhaInferior
        visivel={trazendo}
        titulo={copia.trazer.titulo}
        textoFechar={navegacao.fechar}
        aoFechar={() => setTrazendo(false)}
      >
        <TrazerCopia
          aoRestaurar={() => {
            aoRestaurar()
            avisar()
          }}
        />
      </FolhaInferior>
    </>
  )
}
