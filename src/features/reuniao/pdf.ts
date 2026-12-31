import { Directory, File, Paths } from 'expo-file-system'
import { printToFileAsync } from 'expo-print'
import { shareAsync } from 'expo-sharing'
import { Platform } from 'react-native'

import { FOLHA, type PaginaDoResumo } from '@/domain/pagina-do-resumo'
import { htmlDaFolha } from './htmlDaFolha'

/** O `expo-print` sempre escreve nesta pasta temporária, e só ele a usa. */
const pasta = () => new Directory(Paths.cache, 'Print')

/**
 * No Android, a folha de compartilhamento devolve o controle quando a pessoa volta ao Pitoku, e o outro
 * app ainda pode estar lendo o arquivo. O sistema também não conta se ela desistiu.
 */
const PRAZO_NO_ANDROID = 60_000

let limpeza: ReturnType<typeof setTimeout> | undefined

/**
 * Tira os PDFs que o app gerou. Roda depois de cada um, antes do próximo e quando o app abre, porque ele
 * pode ter sido fechado antes do prazo. Se falhar, a próxima vez tenta de novo.
 */
export function apagarPdfs(): void {
  clearTimeout(limpeza)
  try {
    if (pasta().exists) pasta().delete()
  } catch {
    // O PDF já foi entregue ou nem saiu. Um erro aqui não muda o que a pessoa precisa saber.
  }
}

/** Gera a folha que está na prévia e abre a folha de compartilhamento. O PDF não fica no app. */
export async function compartilharPdf(pagina: PaginaDoResumo, nome: string): Promise<void> {
  apagarPdfs()
  try {
    const { uri } = await printToFileAsync({
      html: htmlDaFolha(pagina),
      width: FOLHA.largura,
      height: FOLHA.altura,
      // Sem isto, o Android aumentaria a letra do papel junto com a do aparelho.
      textZoom: 100,
    })
    const arquivo = new File(uri)
    arquivo.rename(nome)
    await shareAsync(arquivo.uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf' })
  } catch (erro) {
    apagarPdfs()
    throw erro
  }
  if (Platform.OS === 'android') limpeza = setTimeout(apagarPdfs, PRAZO_NO_ANDROID)
  else apagarPdfs()
}
