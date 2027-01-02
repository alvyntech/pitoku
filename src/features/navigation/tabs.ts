import BookOpen from 'lucide-react-native/icons/book-open'
import FileText from 'lucide-react-native/icons/file-text'
import House from 'lucide-react-native/icons/house'
import Target from 'lucide-react-native/icons/target'

/** As abas, na ordem da barra. `route` é o nome do arquivo em `app/(abas)/`. */
export const TABS = [
  { route: 'index', name: 'today', icon: House },
  { route: 'diario', name: 'diary', icon: BookOpen },
  { route: 'plano', name: 'plan', icon: Target },
  { route: 'reuniao', name: 'meeting', icon: FileText },
] as const
