import { useRouter } from 'expo-router'
import Plus from 'lucide-react-native/icons/plus'
import Settings from 'lucide-react-native/icons/settings'

import { useTexts } from '@/features/region/RegionProvider'
import { HeaderButtons, type HeaderButton } from './HeaderButtons'

/** The same on the four tabs, in the same place. What only one screen has comes before. */
export function TabActions({ action }: { action?: HeaderButton }) {
  const router = useRouter()
  const { navigation } = useTexts()

  return (
    <HeaderButtons
      side="right"
      buttons={[
        ...(action ? [action] : []),
        {
          label: navigation.settings,
          symbol: 'gearshape',
          icon: Settings,
          onPress: () => router.navigate('/settings'),
        },
        {
          label: navigation.addEntry,
          symbol: 'plus',
          icon: Plus,
          look: 'prominent',
          onPress: () => router.navigate('/new-entry'),
        },
      ]}
    />
  )
}
