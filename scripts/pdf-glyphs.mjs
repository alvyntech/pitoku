// Extracts from Inter only the glyphs that the meeting PDF uses, into a file that ships in the app.
// The PDF is drawn by an HTML page, which can neither reach the app fonts nor download one.
// Usage: npm run pdf-glyphs
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import subsetFont from 'subset-font'

const ROOT = new URL('..', import.meta.url)
const DESTINATION = new URL('src/features/meeting/pdfGlyphs.json', ROOT)

// Portuguese and the other Latin-script languages, with punctuation. Anything missing, such as an
// emoji, is drawn with a device font.
const UNICODE_RANGES = [
  [0x20, 0x7e],
  [0xa0, 0x17f],
  [0x300, 0x36f],
  [0x2010, 0x2026],
  [0x2030, 0x203a],
  [0x20ac, 0x20ac],
  [0x2122, 0x2122],
  [0x2190, 0x2193],
  [0x2212, 0x2212],
  [0x2260, 0x2265],
]
const GLYPHS = UNICODE_RANGES.flatMap(([from, to]) =>
  Array.from({ length: to - from + 1 }, (_, i) => String.fromCodePoint(from + i)),
).join('')

const split = async (file) => {
  const font = readFileSync(new URL(`node_modules/@expo-google-fonts/inter/${file}`, ROOT))
  const separated = await subsetFont(font, GLYPHS, { targetFormat: 'woff2' })
  return separated.toString('base64')
}

/** The content of pdfGlyphs.json. */
export async function generatePdfGlyphs() {
  const glyphs = {
    400: await split('400Regular/Inter_400Regular.ttf'),
    700: await split('700Bold/Inter_700Bold.ttf'),
  }
  return `${JSON.stringify(glyphs, null, 2)}\n`
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  writeFileSync(DESTINATION, await generatePdfGlyphs())
}
