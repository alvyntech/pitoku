import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'

import { gerarLetras } from '../scripts/letras.mjs'

it('as letras do PDF são as da Inter instalada', async () => {
  const arquivo = new URL('../src/features/meeting/pdfGlyphs.json', import.meta.url)
  // Falhou depois de atualizar a fonte ou mudar as faixas? Rode npm run letras.
  expect(readFileSync(arquivo, 'utf8')).toBe(await gerarLetras())
})
