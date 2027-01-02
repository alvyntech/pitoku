import type { LucideIcon } from 'lucide-react-native'
import ExternalLinkIcon from 'lucide-react-native/icons/external-link'
import { Alert, Linking } from 'react-native'

import { Button } from '@/design-system/Button'
import { useTexts } from '@/features/region/RegionProvider'

type Props = {
  label: string
  /** The name of the channel or source. Tells the buttons apart in the screen reader. */
  destination: string
  url: string
  icon?: LucideIcon
  /** What the press opens, for the screen reader. Without it, says that it opens in the browser. */
  hint?: string
  ifItWontOpen?: { title: string; message: string }
}

/**
 * Opens in the browser or, with `mailto:`, in the email app. If no app can open it, shows the
 * address in writing.
 */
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
