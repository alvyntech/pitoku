import { useTextos } from '@/features/localidade/LocalidadeProvider'
import { EmConstrucao } from '@/features/navegacao/EmConstrucao'
import { TelaDeAba } from '@/features/navegacao/TelaDeAba'

export function TelaHoje() {
  const { hoje } = useTextos()

  return (
    <TelaDeAba titulo={hoje.titulo}>
      <EmConstrucao descricao={hoje.descricao} />
    </TelaDeAba>
  )
}
