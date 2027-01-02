import { useRouter } from 'expo-router'
import ListChecks from 'lucide-react-native/icons/list-checks'

import { Botao } from '@/design-system/Botao'
import { Cartao } from '@/design-system/Cartao'
import { Texto } from '@/design-system/Texto'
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
