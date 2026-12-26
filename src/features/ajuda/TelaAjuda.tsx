import { useTextos } from '@/features/localidade/LocalidadeProvider'
import { EmConstrucao } from '@/features/navegacao/EmConstrucao'
import { TelaEmpilhada } from '@/features/navegacao/TelaEmpilhada'

export function TelaAjuda() {
  const { ajuda } = useTextos()

  return (
    <TelaEmpilhada titulo={ajuda.titulo}>
      <EmConstrucao descricao={ajuda.descricao} />
    </TelaEmpilhada>
  )
}
