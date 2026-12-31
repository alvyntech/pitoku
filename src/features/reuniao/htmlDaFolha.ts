import { FOLHA, MARCADOR, type PaginaDoResumo } from '@/domain/pagina-do-resumo'
import letras from './letras.json'

const { margem, recuo, letra } = FOLHA
const UTIL = FOLHA.largura - 2 * margem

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
 * A folha de `paginarResumo` para o `expo-print`, com as mesmas linhas da prévia, no mesmo lugar. É um
 * desenho que ocupa a largura do papel: a letra não quebra de novo, e tanto faz quantos pontos cada
 * sistema põe em uma página.
 */
export function htmlDaFolha(pagina: PaginaDoResumo): string {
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

  linha(pagina.titulo, margem, margem, FOLHA.linhaDoTitulo, letra.titulo, 700)
  pagina.subtitulo.forEach((texto, i) =>
    linha(
      texto,
      margem,
      margem + FOLHA.linhaDoTitulo + i * FOLHA.linha,
      FOLHA.linha,
      letra.subtitulo,
    ),
  )

  let topo: number = margem + FOLHA.cabecalho
  const recuada = (texto: string, marcador = false) => {
    if (marcador) linha(MARCADOR, margem, topo, FOLHA.linha, letra.corpo)
    linha(texto, margem + recuo, topo, FOLHA.linha, letra.corpo)
    topo += FOLHA.linha
  }
  for (const { titulo, vazio, itens, mais } of pagina.secoes) {
    linha(titulo, margem, topo, FOLHA.linhaDaSecao, letra.secao, 700)
    topo += FOLHA.tituloDaSecao
    for (const texto of vazio) recuada(texto)
    for (const { linhas, pergunta } of itens) {
      linhas.forEach((texto, i) => recuada(texto, i === 0))
      for (const texto of pergunta) recuada(texto)
    }
    if (mais) recuada(mais)
    topo += FOLHA.entreSecoes
  }

  const fim = FOLHA.altura - margem
  desenho.push(`<rect x="${margem}" y="${fim - FOLHA.rodape}" width="${UTIL}" height="0.75"/>`)
  if (pagina.aviso) linha(pagina.aviso, margem, fim - 2 * FOLHA.linha, FOLHA.linha, letra.rodape)
  linha(pagina.assinatura, margem, fim - FOLHA.linha, FOLHA.linha, letra.rodape)

  return `${CABECA}
<title>${escapar(pagina.titulo)}</title>
</head>
<body>
<svg viewBox="0 0 ${FOLHA.largura} ${FOLHA.altura - FOLGA}">
${desenho.join('\n')}
</svg>
</body>
</html>
`
}
