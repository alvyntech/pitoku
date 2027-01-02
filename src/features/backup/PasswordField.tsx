import { TextField } from '@/design-system/TextField'

type Props = {
  label: string
  value: string
  onChange: (value: string) => void
  visible: boolean
  help?: string
  error?: string
}

/** No autocorrect or automatic capitals: they would change the password without the person noticing. */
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
