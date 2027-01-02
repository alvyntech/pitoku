import type { LucideIcon } from 'lucide-react-native'
import ExternalLinkIcon from 'lucide-react-native/icons/external-link'
import { Alert, Linking } from 'react-native'

import { Button } from '@/design-system/Button'
import { useTexts } from '@/features/region/RegionProvider'

type Props = {
  label: string
  /** O nome do canal ou da fonte. Diferencia os botões no leitor de tela. */
  destination: string
  url: string
  icon?: LucideIcon
  /** O que o toque abre, para o leitor de tela. Sem ela, diz que abre no navegador. */
  hint?: string
  ifItWontOpen?: { title: string; message: string }
}

/** Abre no navegador ou, com `mailto:`, no app de e-mail. Se nenhum app puder abrir, mostra o endereço por escrito. */
export function ExternalLink({
  label,
  destination,
  url,
  icon = ExternalLinkIcon,
  hint,
  ifItWontOpen,
}: Props) {
  const { help } = useTexts()

  const open = () =>
    void Linking.openURL(url).catch(() =>
      Alert.alert(
        ifItWontOpen?.title ?? help.linkFailed.title,
        ifItWontOpen?.message ?? help.linkFailed.message(url),
      ),
    )

  return (
    <Button
      label={label}
      a11yLabel={`${label}: ${destination}`}
      hint={hint ?? help.sources.hint}
      variant="secondary"
      icon={icon}
      onPress={open}
    />
  )
}
