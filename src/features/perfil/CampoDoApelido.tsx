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
  const { onboarding: boasVindas } = useTextos()

  return (
    <TextField
      ref={ref}
      label={boasVindas.nickname}
      value={valor}
      onChange={aoMudar}
      example={boasVindas.nicknameExample}
      help={boasVindas.nicknameHelp}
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
