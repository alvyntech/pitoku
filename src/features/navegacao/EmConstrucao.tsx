import { Cartao } from '@/design-system/Cartao'
import { Etiqueta } from '@/design-system/Etiqueta'
import { Texto } from '@/design-system/Texto'
import { useTextos } from '@/features/localidade/LocalidadeProvider'

/** Conteúdo provisório: diz o que a tela vai fazer e que ainda não faz. */
export function EmConstrucao({ descricao }: { descricao: string }) {
  const { navegacao } = useTextos()

  return (
    <Cartao>
      <Etiqueta texto={navegacao.emConstrucao} />
      <Texto>{descricao}</Texto>
    </Cartao>
  )
}
