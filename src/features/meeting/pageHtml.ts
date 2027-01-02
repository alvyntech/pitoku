import { PAGE, BULLET, type SummaryPage } from '@/domain/summary-page'
import letters from './pdfGlyphs.json'

const { margin, indent, fontSize } = PAGE
const USABLE_WIDTH = PAGE.width - 2 * margin

/**
 * O desenho para antes do fim da folha, dentro da margem de baixo, que é branca. Sem essa folga, um
 * arredondamento do motor de impressão bastaria para criar uma segunda página em branco.
 */
const SLACK = 10

/** Do meio da linha até a base das letras, para 1 de tamanho. É a medida da Inter. */
const BASELINE_RATIO = 0.364

const ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}
const escape = (text: string) => text.replace(/[&<>"']/g, (letter) => ESCAPES[letter]!)

// Preto puro, e não o tom da prévia: em uma impressora sem cor, o cinza sai pontilhado. Nada aqui é
// buscado fora do arquivo, e a política barra scripts e endereços mesmo se um texto escapasse.
const HEAD = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; font-src data:">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
${Object.entries(letters)
  .map(
    ([weight, data]) =>
      `@font-face { font-family: Inter; font-weight: ${weight}; font-display: swap; src: url(data:font/woff2;base64,${data}) format('woff2'); }`,
  )
  .join('\n')}
@page { margin: 0; }
html, body { margin: 0; padding: 0; background: #fff; -webkit-text-size-adjust: 100%; text-size-adjust: 100%; }
svg { display: block; width: 100%; break-inside: avoid; font-family: Inter, Roboto, Helvetica, Arial, sans-serif; fill: #000; }
</style>`

/**
 * A folha de `paginateSummary` para o `expo-print`, com as mesmas linhas da prévia, no mesmo lugar. É um
 * desenho que ocupa a largura do papel: a letra não quebra de novo, e tanto faz quantos pontos cada
 * sistema põe em uma página.
 */
export function pageHtml(page: SummaryPage): string {
  const drawing: string[] = []
  const line = (text: string, x: number, top: number, height: number, size: number, weight = 400) =>
    drawing.push(
      `<text x="${x}" y="${(top + height / 2 + size * BASELINE_RATIO).toFixed(2)}" font-size="${size}" font-weight="${weight}">${escape(text)}</text>`,
    )

  line(page.title, margin, margin, PAGE.titleLine, fontSize.title, 700)
  page.subtitle.forEach((text, i) =>
    line(text, margin, margin + PAGE.titleLine + i * PAGE.line, PAGE.line, fontSize.subtitle),
  )

  let top: number = margin + PAGE.header
  const indented = (text: string, bullet = false) => {
    if (bullet) line(BULLET, margin, top, PAGE.line, fontSize.body)
    line(text, margin + indent, top, PAGE.line, fontSize.body)
    top += PAGE.line
  }
  for (const { title, empty, items, more } of page.sections) {
    line(title, margin, top, PAGE.sectionLine, fontSize.section, 700)
    top += PAGE.sectionTitle
    for (const text of empty) indented(text)
    for (const { lines, question } of items) {
      lines.forEach((text, i) => indented(text, i === 0))
      for (const text of question) indented(text)
    }
    if (more) indented(more)
    top += PAGE.sectionGap
  }

  const end = PAGE.height - margin
  drawing.push(
    `<rect x="${margin}" y="${end - PAGE.footer}" width="${USABLE_WIDTH}" height="0.75"/>`,
  )
  if (page.notice) line(page.notice, margin, end - 2 * PAGE.line, PAGE.line, fontSize.footer)
  line(page.signature, margin, end - PAGE.line, PAGE.line, fontSize.footer)

  return `${HEAD}
<title>${escape(page.title)}</title>
</head>
<body>
<svg viewBox="0 0 ${PAGE.width} ${PAGE.height - SLACK}">
${drawing.join('\n')}
</svg>
</body>
</html>
`
}
