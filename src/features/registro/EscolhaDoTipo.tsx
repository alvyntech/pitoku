import { Texto } from '@/design-system/Texto'
import { TIPOS_DE_REGISTRO, type TipoDeRegistro } from '@/domain/registro'
import { useTextos } from '@/features/localidade/LocalidadeProvider'
import { BotoesDeRegistro } from './BotoesDeRegistro'

type Props = { pergunta: string; aoEscolher: (tipo: TipoDeRegistro) => void }

/** Os seis tipos no lugar do formulário, com a explicação de cada um para o leitor de tela. */
export function EscolhaDoTipo({ pergunta, aoEscolher }: Props) {
  const { registro: textos } = useTextos()

  return (
    <>
      <Texto>{pergunta}</Texto>
      <BotoesDeRegistro
        aoEscolher={aoEscolher}
        dicas={
          Object.fromEntries(
            TIPOS_DE_REGISTRO.map((tipo) => [tipo, textos.tipos[tipo].quando]),
          ) as Record<TipoDeRegistro, string>
        }
      />
    </>
  )
}
