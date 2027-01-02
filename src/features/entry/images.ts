import type { EntryType } from '@/domain/entry'
import chat from '../../../assets/entries/chat.png'
import fullDay from '../../../assets/entries/full-day.png'
import shortDay from '../../../assets/entries/short-day.png'
import stayHome from '../../../assets/entries/stay-home.png'
import worked from '../../../assets/entries/worked.png'
import incident from '../../../assets/entries/incident.png'

/** Gerados por `npm run icones`. */
export const IMAGES: Record<EntryType, number> = {
  full_day: fullDay,
  short_day: shortDay,
  stay_home: stayHome,
  incident,
  chat,
  worked,
}
