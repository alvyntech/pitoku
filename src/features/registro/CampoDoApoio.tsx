import { useEffect, useState } from 'react'

import type { Support } from '@/domain/plan'
import { useRepositorios } from '@/features/banco/useRepositorios'
import { useTextos } from '@/features/localidade/LocalidadeProvider'
import { usePerfil } from '@/features/perfil/PortaDoPerfil'
import { CampoDeEscolha } from './CampoDeEscolha'

type Props = { escolhido: string | null; aoEscolher: (id: string | null) => void }

/** Os apoios do plano. Sem nenhum, ou se não der para ler, o campo não aparece: ele é opcional. */
export function CampoDoApoio({ escolhido, aoEscolher }: Props) {
  const { id: perfilId } = usePerfil()
  const { supports: repositorio } = useRepositorios()
  const { entry: registro } = useTextos()
  const [apoios, setApoios] = useState<Support[]>([])

  useEffect(() => {
    let montado = true
    repositorio.list(perfilId).then(
      (lista) => montado && setApoios(lista),
      () => undefined,
    )
    return () => {
      montado = false
    }
  }, [repositorio, perfilId])

  // Um apoio arquivado depois de escolhido continua à vista no rascunho.
  const opcoes = apoios.filter(({ id, archived: arquivado }) => !arquivado || id === escolhido)
  if (opcoes.length === 0) return null

  return (
    <CampoDeEscolha
      rotulo={registro.support}
      opcoes={opcoes.map(({ id, text: texto }) => ({ value: id, label: texto }))}
      escolhida={escolhido}
      aoEscolher={aoEscolher}
    />
  )
}
