import type { EntryType } from '@/domain/entry'
import conversa from '../../../assets/registros/conversa.png'
import diaCompleto from '../../../assets/registros/dia-completo.png'
import diaEncurtado from '../../../assets/registros/dia-encurtado.png'
import ficarEmCasa from '../../../assets/registros/ficar-em-casa.png'
import funcionou from '../../../assets/registros/funcionou.png'
import incidente from '../../../assets/registros/incidente.png'

/** Gerados por `npm run icones`. */
export const DESENHOS: Record<EntryType, number> = {
  full_day: diaCompleto,
  short_day: diaEncurtado,
  stay_home: ficarEmCasa,
  incident: incidente,
  chat: conversa,
  worked: funcionou,
}
