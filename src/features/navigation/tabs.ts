import BookOpen from 'lucide-react-native/icons/book-open'
import FileText from 'lucide-react-native/icons/file-text'
import House from 'lucide-react-native/icons/house'
import Target from 'lucide-react-native/icons/target'

/** The tabs, in bar order. `route` is the name of the folder in `app/(tabs)/`. */
export const TABS = [
  { route: '(today)', name: 'today', icon: House },
  { route: '(diary)', name: 'diary', icon: BookOpen },
  { route: '(plan)', name: 'plan', icon: Target },
  { route: '(meeting)', name: 'meeting', icon: FileText },
] as const
