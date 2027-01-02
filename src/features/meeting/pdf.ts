import { Directory, File, Paths } from 'expo-file-system'
import { printToFileAsync } from 'expo-print'
import { shareAsync } from 'expo-sharing'
import { Platform } from 'react-native'

import { PAGE, type SummaryPage } from '@/domain/summary-page'
import { pageHtml } from './pageHtml'

/** `expo-print` always writes to this temporary folder, and nothing else uses it. */
const folder = () => new Directory(Paths.cache, 'Print')

/**
 * On Android, the share sheet returns control when the person comes back to Pitoku, and the other
 * app may still be reading the file. The system also does not say whether the person gave up.
 */
const ANDROID_DELAY = 60_000

let cleanup: ReturnType<typeof setTimeout> | undefined

/**
 * Removes the PDFs that the app generated. Runs after each one, before the next one and when the
 * app opens, because it may have been closed before the time limit. If it fails, the next run tries
 * again.
 */
export function erasePdfs(): void {
  clearTimeout(cleanup)
  try {
    if (folder().exists) folder().delete()
  } catch {
    // The PDF was already handed over or never got out. An error here does not change what the
    // person needs to know.
  }
}

/** Generates the page in the preview and opens the share sheet. The PDF does not stay in the app. */
export async function sharePdf(page: SummaryPage, name: string): Promise<void> {
  erasePdfs()
  try {
    const { uri } = await printToFileAsync({
      html: pageHtml(page),
      width: PAGE.width,
      height: PAGE.height,
      // Without this, Android would enlarge the text on the paper along with the text on the
      // device.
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
