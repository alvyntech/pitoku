import { Alert } from 'react-native'

import { summarizeDiary, replaceDiary } from '@/data/backup/diary'
import { useBanco } from '@/features/database/DatabaseGate'
import { useTextos } from '@/features/region/RegionProvider'
import { PassosDaCopia } from './RestoreSteps'

/** Traz uma cópia para o diário aberto. Serve em Ajustes e nas boas-vindas, onde ainda não há perfil. */
export function TrazerCopia({ aoRestaurar }: { aoRestaurar: () => void }) {
  const banco = useBanco()
  return (
    <PassosDaCopia
      lerAtual={() => summarizeDiary(banco)}
      aoTrocar={async (diario) => {
        await replaceDiary(banco, diario)
        aoRestaurar()
      }}
    />
  )
}

/** Avisa pelo sistema, porque a tela que restaurou já saiu quando o diário novo aparece. */
export function useAvisoDeRestaurada() {
  const { backup: copia } = useTextos()
  const { title: titulo, message: mensagem } = copia.restore.restored
  return () => Alert.alert(titulo, mensagem)
}
