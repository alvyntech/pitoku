import { useRouter } from 'expo-router'
import Download from 'lucide-react-native/icons/download'
import FileDown from 'lucide-react-native/icons/file-down'

import { Button } from '@/design-system/Button'
import { Card } from '@/design-system/Card'
import { AppText } from '@/design-system/AppText'
import { useTextos } from '@/features/localidade/LocalidadeProvider'

/** A entrada da cópia em Ajustes. */
export function CartaoDaCopia() {
  const { backup: copia } = useTextos()
  const router = useRouter()

  return (
    <Card>
      <AppText variant="section" header>
        {copia.section}
      </AppText>
      <AppText>{copia.description}</AppText>
      <Button
        variant="secondary"
        icon={Download}
        label={copia.openSave}
        onPress={() => router.navigate('/guardar-copia')}
      />
      <Button
        variant="secondary"
        icon={FileDown}
        label={copia.openRestore}
        onPress={() => router.navigate('/trazer-copia')}
      />
    </Card>
  )
}
