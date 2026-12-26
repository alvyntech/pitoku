import { useTextos } from '@/features/localidade/LocalidadeProvider'
import { EmConstrucao } from '@/features/navegacao/EmConstrucao'
import { TelaDeAba } from '@/features/navegacao/TelaDeAba'

export function TelaPlano() {
  const { plano } = useTextos()

  return (
    <TelaDeAba titulo={plano.titulo}>
      <EmConstrucao descricao={plano.descricao} />
    </TelaDeAba>
  )
}
