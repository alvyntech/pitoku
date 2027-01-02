import { useRouter } from 'expo-router'
import Trash from 'lucide-react-native/icons/trash-2'

import { Button } from '@/design-system/Button'
import { Card } from '@/design-system/Card'
import { AppText } from '@/design-system/AppText'
import { useTextos } from '@/features/localidade/LocalidadeProvider'

/** A entrada em Ajustes. Só abre a tela: um toque aqui não apaga nada. */
export function CartaoDeApagar() {
  const { erase: apagar } = useTextos()
  const router = useRouter()

  return (
    <Card>
      <AppText variant="section" header>
        {apagar.section}
      </AppText>
      <AppText>{apagar.summary}</AppText>
      <Button
        variant="secondary"
        icon={Trash}
        label={apagar.open}
        onPress={() => router.navigate('/apagar-tudo')}
      />
    </Card>
  )
}
