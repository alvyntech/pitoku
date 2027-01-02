import { useRouter } from 'expo-router'

import { useTextos } from '@/features/region/RegionProvider'
import { TelaEmpilhada } from '@/features/navigation/StackScreen'
import { useRecarregarDiario } from '@/features/profile/ProfileGate'
import { TrazerCopia, useAvisoDeRestaurada } from './RestoreBackup'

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
