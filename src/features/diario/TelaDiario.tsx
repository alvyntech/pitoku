import { useTextos } from '@/features/localidade/LocalidadeProvider'
import { EmConstrucao } from '@/features/navegacao/EmConstrucao'
import { TelaDeAba } from '@/features/navegacao/TelaDeAba'

export function TelaDiario() {
  const { diario } = useTextos()

  return (
    <TelaDeAba titulo={diario.titulo}>
      <EmConstrucao descricao={diario.descricao} />
    </TelaDeAba>
  )
}
