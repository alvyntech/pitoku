import { useState } from 'react'

import { ListaDeOpcoes } from '@/design-system/ListaDeOpcoes'
import type { DadosDoApoio } from '@/domain/plano'
import { useTextos } from '@/features/localidade/LocalidadeProvider'
import { FolhaDoPlano } from './FolhaDoPlano'

type Props = {
  /** O apoio a editar. Sem ele, a folha cria um e oferece exemplos. */
  apoio?: DadosDoApoio
  /** As frases que o plano já tem, com as arquivadas. Elas saem dos exemplos. */
  cadastrados: readonly string[]
  aoGuardar: (dados: DadosDoApoio) => Promise<void>
  aoFechar: () => void
}

/** Monte só enquanto estiver aberta: o campo começa do que está guardado. */
export function FolhaDoApoio({ apoio, cadastrados, aoGuardar, aoFechar }: Props) {
  const { formularioDoApoio: textos } = useTextos().plano
  const inicial = apoio?.texto ?? ''
  const [texto, setTexto] = useState(inicial)
  const exemplos = textos.exemplos.filter((exemplo) => !cadastrados.includes(exemplo))
  // Somem quando a pessoa escreve a própria frase, para um toque não apagar o que ela escreveu.
  const oferecer =
    !apoio && exemplos.length > 0 && (texto.trim() === '' || exemplos.includes(texto))

  return (
    <FolhaDoPlano
      titulo={apoio ? textos.editar : textos.adicionar}
      textos={textos}
      texto={texto}
      aoMudarTexto={setTexto}
      mudou={texto.trim() !== inicial.trim()}
      aoGuardar={() => aoGuardar({ texto })}
      aoFechar={aoFechar}
    >
      {oferecer && (
        <ListaDeOpcoes
          rotulo={textos.comecarPorExemplo}
          opcoes={exemplos.map((exemplo) => ({ valor: exemplo, rotulo: exemplo }))}
          escolhida={texto}
          aoEscolher={setTexto}
        />
      )}
    </FolhaDoPlano>
  )
}
