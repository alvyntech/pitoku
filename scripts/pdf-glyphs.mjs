// Separa da Inter só as letras que o PDF da reunião usa e as põe em um arquivo que vai dentro do app.
// O PDF é desenhado por uma página HTML, que não alcança as fontes do app nem pode baixar uma.
// Uso: npm run letras
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import subsetFont from 'subset-font'

const RAIZ = new URL('..', import.meta.url)
const DESTINO = new URL('src/features/meeting/pdfGlyphs.json', RAIZ)

// O português e os outros idiomas de alfabeto latino, com a pontuação. O que faltar, como um emoji,
// sai com uma fonte do aparelho.
const FAIXAS = [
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
const LETRAS = FAIXAS.flatMap(([de, ate]) =>
  Array.from({ length: ate - de + 1 }, (_, i) => String.fromCodePoint(de + i)),
).join('')

const separar = async (arquivo) => {
  const fonte = readFileSync(new URL(`node_modules/@expo-google-fonts/inter/${arquivo}`, RAIZ))
  const separada = await subsetFont(fonte, LETRAS, { targetFormat: 'woff2' })
  return separada.toString('base64')
}

/** O conteúdo de letras.json. */
export async function gerarLetras() {
  const letras = {
    400: await separar('400Regular/Inter_400Regular.ttf'),
    700: await separar('700Bold/Inter_700Bold.ttf'),
  }
  return `${JSON.stringify(letras, null, 2)}\n`
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  writeFileSync(DESTINO, await gerarLetras())
}
