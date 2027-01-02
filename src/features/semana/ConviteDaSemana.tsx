import { useRouter } from 'expo-router'
import ListChecks from 'lucide-react-native/icons/list-checks'

import { Botao } from '@/design-system/Button'
import { Cartao } from '@/design-system/Card'
import { Texto } from '@/design-system/AppText'
import { useTextos } from '@/features/localidade/LocalidadeProvider'

/** A entrada da revisão, na aba do plano. Não diz se falta responder, para não cobrar. */
export function ConviteDaSemana() {
  const router = useRouter()
  const { weeklyReview: semana } = useTextos()

  return (
    <Cartao>
      <Texto variante="secao" cabecalho>
        {semana.titulo}
      </Texto>
      <Texto>{semana.convite}</Texto>
      <Botao
        icone={ListChecks}
        rotulo={semana.abrir}
        aoTocar={() => router.navigate('/apoios-da-semana')}
      />
    </Cartao>
  )
}
