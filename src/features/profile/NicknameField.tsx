import type { ComponentRef, Ref } from 'react'
import type { TextInput } from 'react-native'

import { TextField } from '@/design-system/TextField'
import { useTexts } from '@/features/region/RegionProvider'

type Props = {
  ref?: Ref<ComponentRef<typeof TextInput>>
  value: string
  onChange: (value: string) => void
  error?: string
}

export function NicknameField({ ref, value, onChange, error }: Props) {
  const { onboarding } = useTexts()

  return (
    <TextField
      ref={ref}
      label={onboarding.nickname}
      value={value}
      onChange={onChange}
      example={onboarding.nicknameExample}
      help={onboarding.nicknameHelp}
      error={error}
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
