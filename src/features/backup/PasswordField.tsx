import { TextField } from '@/design-system/TextField'

type Props = {
  label: string
  value: string
  onChange: (valor: string) => void
  visivel: boolean
  help?: string
  error?: string
}

/** Sem correção nem maiúscula automática: elas mudariam a senha sem a pessoa notar. */
export function CampoDeSenha({ visivel, ...campo }: Props) {
  return (
    <TextField
      {...campo}
      keyboard={{
        autoCapitalize: 'none',
        autoComplete: 'off',
        autoCorrect: false,
        secureTextEntry: !visivel,
      }}
    />
  )
}
