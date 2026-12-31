import { CartaoDeApagar } from '@/features/apagar/CartaoDeApagar'
import { CartaoDaAparencia } from '@/features/aparencia/CartaoDaAparencia'
import { CartaoDaCopia } from '@/features/copia/CartaoDaCopia'
import { useTextos } from '@/features/localidade/LocalidadeProvider'
import { TelaEmpilhada } from '@/features/navegacao/TelaEmpilhada'
import { CartaoDoPerfil } from '@/features/perfil/CartaoDoPerfil'
import { CartaoSobre } from '@/features/sobre/CartaoSobre'

export function TelaAjustes() {
  const { ajustes } = useTextos()

  return (
    <TelaEmpilhada titulo={ajustes.titulo}>
      <CartaoDoPerfil />
      <CartaoDaAparencia />
      <CartaoDaCopia />
      <CartaoDeApagar />
      <CartaoSobre />
    </TelaEmpilhada>
  )
}
