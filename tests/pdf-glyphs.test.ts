import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'

import { generatePdfGlyphs } from '../scripts/pdf-glyphs.mjs'

it('the PDF glyphs are those of the installed Inter', async () => {
  const file = new URL('../src/features/meeting/pdfGlyphs.json', import.meta.url)
  // Falhou depois de atualizar a fonte ou mudar as faixas? Rode npm run pdf-glyphs.
  expect(readFileSync(file, 'utf8')).toBe(await generatePdfGlyphs())
})
