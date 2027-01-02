import type { ComponentRef, Ref } from 'react'
import type { TextInput } from 'react-native'

import { Campo } from '@/design-system/TextField'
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
    <Campo
      ref={ref}
      rotulo={boasVindas.apelido}
      valor={valor}
      aoMudar={aoMudar}
      exemplo={boasVindas.exemploDeApelido}
      ajuda={boasVindas.ajudaDoApelido}
      erro={erro}
      teclado={{
        autoCapitalize: 'words',
        autoComplete: 'off',
        autoCorrect: false,
        maxLength: 18,
        returnKeyType: 'done',
      }}
    />
  )
}
