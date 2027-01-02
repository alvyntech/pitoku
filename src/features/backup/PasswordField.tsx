import { TextField } from '@/design-system/TextField'

type Props = {
  label: string
  value: string
  onChange: (value: string) => void
  visible: boolean
  help?: string
  error?: string
}

/** Sem correção nem maiúscula automática: elas mudariam a senha sem a pessoa notar. */
export function PasswordField({ visible, ...field }: Props) {
  return (
    <TextField
      {...field}
      keyboard={{
        autoCapitalize: 'none',
        autoComplete: 'off',
        autoCorrect: false,
        secureTextEntry: !visible,
      }}
    />
  )
}
