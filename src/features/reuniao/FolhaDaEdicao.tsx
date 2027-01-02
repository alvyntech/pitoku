import { useRef, useState, type ComponentRef } from 'react'
import type { TextInput } from 'react-native'

import { Button } from '@/design-system/Button'
import { TextField } from '@/design-system/TextField'
import { Sheet } from '@/design-system/Sheet'
import { AppText } from '@/design-system/AppText'
import type { AdjustedItem } from '@/domain/summary-adjustments'
import { useTextos } from '@/features/localidade/LocalidadeProvider'
import { usePerguntaAntesDeSair } from '@/features/navegacao/useConfirmarSaida'

type Props = { item: AdjustedItem; aoUsar: (texto: string) => void; aoFechar: () => void }

/** Muda como um item aparece no resumo. Não recebe o registro, e por isso não tem como mudá-lo. */
export function FolhaDaEdicao({ item, aoUsar, aoFechar }: Props) {
  const { meeting: reuniao, navigation: navegacao } = useTextos()
  const perguntarAntesDeSair = usePerguntaAntesDeSair()
  const [texto, setTexto] = useState(item.text)
  const [falta, setFalta] = useState(false)
  const campo = useRef<ComponentRef<typeof TextInput>>(null)
  const textos = reuniao.edit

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
    <Sheet
      visible
      title={textos.title}
      closeText={navegacao.close}
      onClose={() => (texto === item.text ? aoFechar() : perguntarAntesDeSair(aoFechar))}
    >
      <TextField
        ref={campo}
        multiline
        label={textos.text}
        value={texto}
        onChange={(novo) => {
          setTexto(novo)
          setFalta(false)
        }}
        help={textos.help}
        error={falta ? textos.missing : undefined}
      />
      {item.question !== null && <AppText color="textSecondary">{item.question}</AppText>}
      <Button label={textos.use} onPress={usar} />
    </Sheet>
  )
}
