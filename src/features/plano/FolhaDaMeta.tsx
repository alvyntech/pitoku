import { useState } from 'react'

import { TextField } from '@/design-system/TextField'
import type { GoalData } from '@/domain/plan'
import { useTextos } from '@/features/localidade/LocalidadeProvider'
import { FolhaDoPlano } from './FolhaDoPlano'

type Props = {
  /** A meta a editar. Sem ela, a folha cria uma. */
  meta?: GoalData
  aoGuardar: (dados: GoalData) => Promise<void>
  aoFechar: () => void
}

/** Monte só enquanto estiver aberta: os campos começam do que está guardado. */
export function FolhaDaMeta({ meta, aoGuardar, aoFechar }: Props) {
  const { formularioDaMeta: textos } = useTextos().plan
  const inicial = { texto: meta?.text ?? '', criterio: meta?.criterion ?? '' }
  const [texto, setTexto] = useState(inicial.texto)
  const [criterio, setCriterio] = useState(inicial.criterio)

  return (
    <FolhaDoPlano
      titulo={meta ? textos.editar : textos.adicionar}
      textos={textos}
      texto={texto}
      aoMudarTexto={setTexto}
      mudou={texto.trim() !== inicial.texto.trim() || criterio.trim() !== inicial.criterio.trim()}
      aoGuardar={() => aoGuardar({ text: texto, criterion: criterio })}
      aoFechar={aoFechar}
    >
      <TextField
        label={textos.criterio}
        value={criterio}
        onChange={setCriterio}
        example={textos.exemploDeCriterio}
        help={textos.ajudaDoCriterio}
        multiline
      />
    </FolhaDoPlano>
  )
}
