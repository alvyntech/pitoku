import { useTextos } from '@/features/localidade/LocalidadeProvider'
import { EmConstrucao } from '@/features/navegacao/EmConstrucao'
import { TelaDeAba } from '@/features/navegacao/TelaDeAba'

export function TelaReuniao() {
  const { reuniao } = useTextos()

  return (
    <TelaDeAba titulo={reuniao.titulo}>
      <EmConstrucao descricao={reuniao.descricao} />
    </TelaDeAba>
  )
}
