import { Directory, File, Paths } from 'expo-file-system'
import { printToFileAsync } from 'expo-print'
import { shareAsync } from 'expo-sharing'
import { Platform } from 'react-native'

import { PAGE, type SummaryPage } from '@/domain/summary-page'
import { pageHtml } from './pageHtml'

/** O `expo-print` sempre escreve nesta pasta temporária, e só ele a usa. */
const folder = () => new Directory(Paths.cache, 'Print')

/**
 * No Android, a folha de compartilhamento devolve o controle quando a pessoa volta ao Pitoku, e o outro
 * app ainda pode estar lendo o arquivo. O sistema também não conta se ela desistiu.
 */
const ANDROID_DELAY = 60_000

let cleanup: ReturnType<typeof setTimeout> | undefined

/**
 * Tira os PDFs que o app gerou. Roda depois de cada um, antes do próximo e quando o app abre, porque ele
 * pode ter sido fechado antes do prazo. Se falhar, a próxima vez tenta de novo.
 */
export function erasePdfs(): void {
  clearTimeout(cleanup)
  try {
    if (folder().exists) folder().delete()
  } catch {
    // O PDF já foi entregue ou nem saiu. Um erro aqui não muda o que a pessoa precisa saber.
  }
}

/** Gera a folha que está na prévia e abre a folha de compartilhamento. O PDF não fica no app. */
export async function sharePdf(page: SummaryPage, name: string): Promise<void> {
  erasePdfs()
  try {
    const { uri } = await printToFileAsync({
      html: pageHtml(page),
      width: PAGE.width,
      height: PAGE.height,
      // Sem isto, o Android aumentaria a letra do papel junto com a do aparelho.
      textZoom: 100,
    })
    const file = new File(uri)
    file.rename(name)
    await shareAsync(file.uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf' })
  } catch (error) {
    erasePdfs()
    throw error
  }
  if (Platform.OS === 'android') cleanup = setTimeout(erasePdfs, ANDROID_DELAY)
  else erasePdfs()
}
