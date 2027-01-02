import { useRouter } from 'expo-router'
import Info from 'lucide-react-native/icons/info'

import { Button } from '@/design-system/Button'
import { Card } from '@/design-system/Card'
import { AppText } from '@/design-system/AppText'
import { useTextos } from '@/features/localidade/LocalidadeProvider'

/** A entrada em Ajustes. */
export function CartaoSobre() {
  const { sobre } = useTextos()
  const router = useRouter()

  return (
    <Card>
      <AppText variant="section" header>
        {sobre.titulo}
      </AppText>
      <AppText>{sobre.resumo}</AppText>
      <Button
        variant="secondary"
        icon={Info}
        label={sobre.abrir}
        onPress={() => router.navigate('/sobre')}
      />
    </Card>
  )
}
