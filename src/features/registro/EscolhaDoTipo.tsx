import { Texto } from '@/design-system/AppText'
import { ENTRY_TYPES, type EntryType } from '@/domain/entry'
import { useTextos } from '@/features/localidade/LocalidadeProvider'
import { BotoesDeRegistro } from './BotoesDeRegistro'

type Props = { pergunta: string; aoEscolher: (tipo: EntryType) => void }

/** Os seis tipos no lugar do formulário, com a explicação de cada um para o leitor de tela. */
export function EscolhaDoTipo({ pergunta, aoEscolher }: Props) {
  const { entry: textos } = useTextos()

  return (
    <>
      <Texto>{pergunta}</Texto>
      <BotoesDeRegistro
        aoEscolher={aoEscolher}
        dicas={
          Object.fromEntries(
            ENTRY_TYPES.map((tipo) => [tipo, textos.types[tipo].quando]),
          ) as Record<EntryType, string>
        }
      />
    </>
  )
}
