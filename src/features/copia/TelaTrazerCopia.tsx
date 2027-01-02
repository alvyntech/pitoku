import { useRouter } from 'expo-router'

import { useTextos } from '@/features/localidade/LocalidadeProvider'
import { TelaEmpilhada } from '@/features/navegacao/TelaEmpilhada'
import { useRecarregarDiario } from '@/features/perfil/PortaDoPerfil'
import { TrazerCopia, useAvisoDeRestaurada } from './TrazerCopia'

// Não usa `useConfirmarSaida`: a senha já existe, e sair daqui não perde nada.
export function TelaTrazerCopia() {
  const { backup: copia } = useTextos()
  const router = useRouter()
  const recarregar = useRecarregarDiario()
  const avisar = useAvisoDeRestaurada()

  return (
    <TelaEmpilhada titulo={copia.restore.title}>
      <TrazerCopia
        aoRestaurar={() => {
          router.dismissTo('/')
          recarregar()
          avisar()
        }}
      />
    </TelaEmpilhada>
  )
}
