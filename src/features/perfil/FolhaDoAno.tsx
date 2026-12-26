import { FolhaInferior } from '@/design-system/FolhaInferior'
import { ListaDeOpcoes } from '@/design-system/ListaDeOpcoes'
import { useLocalidade } from '@/features/localidade/LocalidadeProvider'

type Props = {
  visivel: boolean
  /** A posição em `anosEscolares`. */
  escolhido: number | null
  aoEscolher: (anoEscolar: number) => void
  aoFechar: () => void
}

/** Os anos escolares da localidade. Um toque escolhe. */
export function FolhaDoAno({ visivel, escolhido, aoEscolher, aoFechar }: Props) {
  const { localidade, textos } = useLocalidade()
  const { boasVindas, navegacao } = textos

  return (
    <FolhaInferior
      visivel={visivel}
      titulo={boasVindas.anoEscolar}
      textoFechar={navegacao.fechar}
      aoFechar={aoFechar}
    >
      <ListaDeOpcoes
        rotulo={boasVindas.perguntaDoAno}
        opcoes={localidade.anosEscolares.map((ano, posicao) => ({
          valor: String(posicao),
          rotulo: ano,
        }))}
        escolhida={escolhido === null ? null : String(escolhido)}
        aoEscolher={(valor) => aoEscolher(Number(valor))}
      />
    </FolhaInferior>
  )
}
