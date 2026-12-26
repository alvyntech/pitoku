import { useTextos } from '@/features/localidade/LocalidadeProvider'
import { EmConstrucao } from '@/features/navegacao/EmConstrucao'
import { TelaEmpilhada } from '@/features/navegacao/TelaEmpilhada'

export function TelaAjustes() {
  const { ajustes } = useTextos()

  return (
    <TelaEmpilhada titulo={ajustes.titulo}>
      <EmConstrucao descricao={ajustes.descricao} />
    </TelaEmpilhada>
  )
}
