import { useRouter } from 'expo-router'
import X from 'lucide-react-native/icons/x'

import { useTexts } from '@/features/region/RegionProvider'
import { HeaderButtons } from './HeaderButtons'

/** For a `modal` route, which has no back button on iPhone. */
export function CloseButton() {
  const router = useRouter()
  const { navigation } = useTexts()

  return (
    <HeaderButtons
      side="left"
      buttons={[{ label: navigation.close, symbol: 'xmark', icon: X, onPress: router.back }]}
    />
  )
}
