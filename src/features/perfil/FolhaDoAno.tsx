import { Sheet } from '@/design-system/Sheet'
import { OptionList } from '@/design-system/OptionList'
import { useLocalidade } from '@/features/localidade/LocalidadeProvider'

type Props = {
  visivel: boolean
  /** A posição em `grades`. */
  escolhido: number | null
  aoEscolher: (anoEscolar: number) => void
  aoFechar: () => void
}

/** Os anos escolares da localidade. Um toque escolhe. */
export function FolhaDoAno({ visivel, escolhido, aoEscolher, aoFechar }: Props) {
  const { localidade, textos } = useLocalidade()
  const { onboarding: boasVindas, navigation: navegacao } = textos

  return (
    <Sheet
      visible={visivel}
      title={boasVindas.grade}
      closeText={navegacao.close}
      onClose={aoFechar}
    >
      <OptionList
        label={boasVindas.gradeQuestion}
        options={localidade.grades.map((ano, posicao) => ({
          value: String(posicao),
          label: ano,
        }))}
        selected={escolhido === null ? null : String(escolhido)}
        onSelect={(valor) => aoEscolher(Number(valor))}
      />
    </Sheet>
  )
}
