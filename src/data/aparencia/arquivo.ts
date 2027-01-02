import { File } from 'expo-file-system'

import { aparenciaDe, APARENCIA_PADRAO, type Aparencia } from '@/domain/appearance'
import { pastaDoBanco } from '../apagar/arquivos'

// Fora do banco cifrado, porque a aparência vale antes de ele abrir. Na mesma pasta, para o apagar tudo
// levar junto e o backup do sistema não levar. Aqui não entra nada do diário.
const arquivo = () => new File(pastaDoBanco(), 'pitoku.aparencia.json')

/** Lê na hora, para o primeiro desenho já sair certo. Sem um arquivo que dê para ler, segue o aparelho. */
export function lerAparencia(): Aparencia {
  try {
    return aparenciaDe(JSON.parse(arquivo().textSync()))
  } catch {
    return APARENCIA_PADRAO
  }
}

/** `false` se não deu para guardar. */
export function guardarAparencia(aparencia: Aparencia): boolean {
  try {
    const destino = arquivo()
    if (!destino.exists) destino.create({ intermediates: true })
    destino.writeSync(JSON.stringify(aparencia))
    return true
  } catch {
    return false
  }
}
