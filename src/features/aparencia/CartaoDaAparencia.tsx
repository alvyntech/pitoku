import { useState } from 'react'

import { Cartao } from '@/design-system/Cartao'
import { ListaDeOpcoes } from '@/design-system/ListaDeOpcoes'
import { MensagemDeErro } from '@/design-system/MensagemDeErro'
import { Texto } from '@/design-system/Texto'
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
    <Cartao>
      <Texto variante="secao" cabecalho>
        {textos.secao}
      </Texto>
      {!guardou && <MensagemDeErro texto={textos.naoGuardou} />}
      <ListaDeOpcoes
        rotulo={textos.tema}
        opcoes={THEMES.map((valor) => ({ valor, rotulo: textos.temas[valor] }))}
        escolhida={aparencia.theme}
        aoEscolher={(tema) => mudar({ theme: tema })}
      />
      <ListaDeOpcoes
        rotulo={textos.movimento}
        opcoes={MOTIONS.map((valor) => ({ valor, ...textos.movimentos[valor] }))}
        escolhida={aparencia.motion}
        aoEscolher={(movimento) => mudar({ motion: movimento })}
      />
      <Texto>{textos.letra}</Texto>
      <Texto>{textos.semSomNemAviso}</Texto>
    </Cartao>
  )
}
