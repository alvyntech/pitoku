import type { TipoDeRegistro } from '@/domain/registro'
import conversa from '../../../assets/registros/conversa.png'
import diaCompleto from '../../../assets/registros/dia-completo.png'
import diaEncurtado from '../../../assets/registros/dia-encurtado.png'
import ficarEmCasa from '../../../assets/registros/ficar-em-casa.png'
import funcionou from '../../../assets/registros/funcionou.png'
import incidente from '../../../assets/registros/incidente.png'

/** Gerados por `npm run icones`. */
export const DESENHOS: Record<TipoDeRegistro, number> = {
  dia_completo: diaCompleto,
  dia_encurtado: diaEncurtado,
  ficar_em_casa: ficarEmCasa,
  incidente,
  conversa,
  funcionou,
}
