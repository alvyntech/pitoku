import type { ComponentRef, Ref } from 'react'
import type { TextInput } from 'react-native'

import { TextField } from '@/design-system/TextField'
import { useTextos } from '@/features/localidade/LocalidadeProvider'

type Props = {
  ref?: Ref<ComponentRef<typeof TextInput>>
  valor: string
  aoMudar: (valor: string) => void
  erro?: string
}

export function CampoDoApelido({ ref, valor, aoMudar, erro }: Props) {
  const { boasVindas } = useTextos()

  return (
    <TextField
      ref={ref}
      label={boasVindas.apelido}
      value={valor}
      onChange={aoMudar}
      example={boasVindas.exemploDeApelido}
      help={boasVindas.ajudaDoApelido}
      error={erro}
      keyboard={{
        autoCapitalize: 'words',
        autoComplete: 'off',
        autoCorrect: false,
        maxLength: 18,
        returnKeyType: 'done',
      }}
    />
  )
}
