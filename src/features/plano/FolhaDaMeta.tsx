import { useState } from 'react'

import { Campo } from '@/design-system/Campo'
import type { DadosDaMeta } from '@/domain/plano'
import { useTextos } from '@/features/localidade/LocalidadeProvider'
import { FolhaDoPlano } from './FolhaDoPlano'

type Props = {
  /** A meta a editar. Sem ela, a folha cria uma. */
  meta?: DadosDaMeta
  aoGuardar: (dados: DadosDaMeta) => Promise<void>
  aoFechar: () => void
}

/** Monte só enquanto estiver aberta: os campos começam do que está guardado. */
export function FolhaDaMeta({ meta, aoGuardar, aoFechar }: Props) {
  const { formularioDaMeta: textos } = useTextos().plano
  const inicial = { texto: meta?.texto ?? '', criterio: meta?.criterio ?? '' }
  const [texto, setTexto] = useState(inicial.texto)
  const [criterio, setCriterio] = useState(inicial.criterio)

  return (
    <FolhaDoPlano
      titulo={meta ? textos.editar : textos.adicionar}
      textos={textos}
      texto={texto}
      aoMudarTexto={setTexto}
      mudou={texto.trim() !== inicial.texto.trim() || criterio.trim() !== inicial.criterio.trim()}
      aoGuardar={() => aoGuardar({ texto, criterio })}
      aoFechar={aoFechar}
    >
      <Campo
        rotulo={textos.criterio}
        valor={criterio}
        aoMudar={setCriterio}
        exemplo={textos.exemploDeCriterio}
        ajuda={textos.ajudaDoCriterio}
        variasLinhas
      />
    </FolhaDoPlano>
  )
}
