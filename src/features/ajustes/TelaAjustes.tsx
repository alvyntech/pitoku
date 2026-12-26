import { CartaoDeApagar } from '@/features/apagar/CartaoDeApagar'
import { CartaoDaCopia } from '@/features/copia/CartaoDaCopia'
import { useTextos } from '@/features/localidade/LocalidadeProvider'
import { EmConstrucao } from '@/features/navegacao/EmConstrucao'
import { TelaEmpilhada } from '@/features/navegacao/TelaEmpilhada'

export function TelaAjustes() {
  const { ajustes } = useTextos()

  return (
    <TelaEmpilhada titulo={ajustes.titulo}>
      <CartaoDaCopia />
      <EmConstrucao descricao={ajustes.descricao} />
      <CartaoDeApagar />
    </TelaEmpilhada>
  )
}
