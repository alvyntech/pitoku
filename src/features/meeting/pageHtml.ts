import { PAGE, BULLET, type SummaryPage } from '@/domain/summary-page'
import letras from './pdfGlyphs.json'

const { margin: margem, indent: recuo, fontSize: letra } = PAGE
const UTIL = PAGE.width - 2 * margem

/**
 * O desenho para antes do fim da folha, dentro da margem de baixo, que é branca. Sem essa folga, um
 * arredondamento do motor de impressão bastaria para criar uma segunda página em branco.
 */
const FOLGA = 10

/** Do meio da linha até a base das letras, para 1 de tamanho. É a medida da Inter. */
const ATE_A_BASE = 0.364

const ESPECIAIS: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}
const escapar = (texto: string) => texto.replace(/[&<>"']/g, (letra) => ESPECIAIS[letra]!)

// Preto puro, e não o tom da prévia: em uma impressora sem cor, o cinza sai pontilhado. Nada aqui é
// buscado fora do arquivo, e a política barra scripts e endereços mesmo se um texto escapasse.
const CABECA = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; font-src data:">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
${Object.entries(letras)
  .map(
    ([peso, dados]) =>
      `@font-face { font-family: Inter; font-weight: ${peso}; font-display: swap; src: url(data:font/woff2;base64,${dados}) format('woff2'); }`,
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
export function htmlDaFolha(pagina: SummaryPage): string {
  const desenho: string[] = []
  const linha = (
    texto: string,
    x: number,
    topo: number,
    altura: number,
    tamanho: number,
    peso = 400,
  ) =>
    desenho.push(
      `<text x="${x}" y="${(topo + altura / 2 + tamanho * ATE_A_BASE).toFixed(2)}" font-size="${tamanho}" font-weight="${peso}">${escapar(texto)}</text>`,
    )

  linha(pagina.title, margem, margem, PAGE.titleLine, letra.title, 700)
  pagina.subtitle.forEach((texto, i) =>
    linha(texto, margem, margem + PAGE.titleLine + i * PAGE.line, PAGE.line, letra.subtitle),
  )

  let topo: number = margem + PAGE.header
  const recuada = (texto: string, marcador = false) => {
    if (marcador) linha(BULLET, margem, topo, PAGE.line, letra.body)
    linha(texto, margem + recuo, topo, PAGE.line, letra.body)
    topo += PAGE.line
  }
  for (const { title: titulo, empty: vazio, items: itens, more: mais } of pagina.sections) {
    linha(titulo, margem, topo, PAGE.sectionLine, letra.section, 700)
    topo += PAGE.sectionTitle
    for (const texto of vazio) recuada(texto)
    for (const { lines: linhas, question: pergunta } of itens) {
      linhas.forEach((texto, i) => recuada(texto, i === 0))
      for (const texto of pergunta) recuada(texto)
    }
    if (mais) recuada(mais)
    topo += PAGE.sectionGap
  }

  const fim = PAGE.height - margem
  desenho.push(`<rect x="${margem}" y="${fim - PAGE.footer}" width="${UTIL}" height="0.75"/>`)
  if (pagina.notice) linha(pagina.notice, margem, fim - 2 * PAGE.line, PAGE.line, letra.footer)
  linha(pagina.signature, margem, fim - PAGE.line, PAGE.line, letra.footer)

  return `${CABECA}
<title>${escapar(pagina.title)}</title>
</head>
<body>
<svg viewBox="0 0 ${PAGE.width} ${PAGE.height - FOLGA}">
${desenho.join('\n')}
</svg>
</body>
</html>
`
}
