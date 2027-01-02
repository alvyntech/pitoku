import type { EntryType } from '@/domain/entry'
import chat from '../../../assets/registros/conversa.png'
import fullDay from '../../../assets/registros/dia-completo.png'
import shortDay from '../../../assets/registros/dia-encurtado.png'
import stayHome from '../../../assets/registros/ficar-em-casa.png'
import worked from '../../../assets/registros/funcionou.png'
import incident from '../../../assets/registros/incidente.png'

/** Gerados por `npm run icones`. */
export const IMAGES: Record<EntryType, number> = {
  full_day: fullDay,
  short_day: shortDay,
  stay_home: stayHome,
  incident,
  chat,
  worked,
}
