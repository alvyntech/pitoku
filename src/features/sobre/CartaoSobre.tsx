import { useRouter } from 'expo-router'
import Info from 'lucide-react-native/icons/info'

import { Button } from '@/design-system/Button'
import { Card } from '@/design-system/Card'
import { AppText } from '@/design-system/AppText'
import { useTextos } from '@/features/localidade/LocalidadeProvider'

/** A entrada em Ajustes. */
export function CartaoSobre() {
  const { about: sobre } = useTextos()
  const router = useRouter()

  return (
    <Card>
      <AppText variant="section" header>
        {sobre.title}
      </AppText>
      <AppText>{sobre.summary}</AppText>
      <Button
        variant="secondary"
        icon={Info}
        label={sobre.open}
        onPress={() => router.navigate('/sobre')}
      />
    </Card>
  )
}
