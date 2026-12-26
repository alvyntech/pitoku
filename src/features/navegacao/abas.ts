import BookOpen from 'lucide-react-native/icons/book-open'
import FileText from 'lucide-react-native/icons/file-text'
import House from 'lucide-react-native/icons/house'
import Target from 'lucide-react-native/icons/target'

/** As abas, na ordem da barra. `rota` é o nome do arquivo em `app/(abas)/`. */
export const ABAS = [
  { rota: 'index', nome: 'hoje', icone: House },
  { rota: 'diario', nome: 'diario', icone: BookOpen },
  { rota: 'plano', nome: 'plano', icone: Target },
  { rota: 'reuniao', nome: 'reuniao', icone: FileText },
] as const
