import { useRouter } from 'expo-router'
import ListChecks from 'lucide-react-native/icons/list-checks'

import { Button } from '@/design-system/Button'
import { Card } from '@/design-system/Card'
import { AppText } from '@/design-system/AppText'
import { useTextos } from '@/features/localidade/LocalidadeProvider'

/** A entrada da revisão, na aba do plano. Não diz se falta responder, para não cobrar. */
export function ConviteDaSemana() {
  const router = useRouter()
  const { weeklyReview: semana } = useTextos()

  return (
    <Card>
      <AppText variant="section" header>
        {semana.titulo}
      </AppText>
      <AppText>{semana.convite}</AppText>
      <Button
        icon={ListChecks}
        label={semana.abrir}
        onPress={() => router.navigate('/apoios-da-semana')}
      />
    </Card>
  )
}
