import { useRef, useState, type ComponentRef } from 'react'
import type { TextInput } from 'react-native'

import { Botao } from '@/design-system/Botao'
import { Campo } from '@/design-system/Campo'
import { FolhaInferior } from '@/design-system/FolhaInferior'
import { Texto } from '@/design-system/Texto'
import type { ItemAjustado } from '@/domain/summary-adjustments'
import { useTextos } from '@/features/localidade/LocalidadeProvider'
import { usePerguntaAntesDeSair } from '@/features/navegacao/useConfirmarSaida'

type Props = { item: ItemAjustado; aoUsar: (texto: string) => void; aoFechar: () => void }

/** Muda como um item aparece no resumo. Não recebe o registro, e por isso não tem como mudá-lo. */
export function FolhaDaEdicao({ item, aoUsar, aoFechar }: Props) {
  const { reuniao, navegacao } = useTextos()
  const perguntarAntesDeSair = usePerguntaAntesDeSair()
  const [texto, setTexto] = useState(item.texto)
  const [falta, setFalta] = useState(false)
  const campo = useRef<ComponentRef<typeof TextInput>>(null)
  const textos = reuniao.edicao

  function usar() {
    if (texto.trim() === '') {
      setFalta(true)
      campo.current?.focus()
      return
    }
    aoUsar(texto)
    aoFechar()
  }

  return (
    <FolhaInferior
      visivel
      titulo={textos.titulo}
      textoFechar={navegacao.fechar}
      aoFechar={() => (texto === item.texto ? aoFechar() : perguntarAntesDeSair(aoFechar))}
    >
      <Campo
        ref={campo}
        variasLinhas
        rotulo={textos.texto}
        valor={texto}
        aoMudar={(novo) => {
          setTexto(novo)
          setFalta(false)
        }}
        ajuda={textos.ajuda}
        erro={falta ? textos.falta : undefined}
      />
      {item.pergunta !== null && <Texto cor="textoSecundario">{item.pergunta}</Texto>}
      <Botao rotulo={textos.usar} aoTocar={usar} />
    </FolhaInferior>
  )
}
