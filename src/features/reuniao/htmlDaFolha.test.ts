import { expect, it } from 'vitest'

import { PAGE, paginateSummary, type SummaryPage } from '@/domain/summary-page'
import type { SummaryItem, Summary } from '@/domain/summary'
import { htmlDaFolha } from './htmlDaFolha'

const item = (id: string, texto: string, pergunta: string | null = null): SummaryItem => ({
  id,
  text: texto,
  facts: texto,
  question: pergunta,
  priority: false,
})
const resumo = (itens: SummaryItem[], outros: Partial<Summary> = {}): Summary => ({
  title: 'Reunião escolar · PEI',
  subtitle: 'Léo · 8º ano',
  sections: [
    { id: 'worked', title: 'O que funcionou', items: itens, empty: 'Ainda não há exemplos.' },
    { id: 'incidents', title: 'Incidentes', items: [], empty: 'Nenhum incidente.' },
  ],
  signature: 'Registro da família',
  ...outros,
})
const paginar = (dados: Summary) =>
  paginateSummary(dados, {
    more: (n) => `Mais ${n} no texto completo.`,
    notice: (fora) => `${fora} itens ficaram fora.`,
  })

const linhasDa = (pagina: SummaryPage) => [
  pagina.title,
  ...pagina.subtitle,
  ...pagina.sections.flatMap(({ title: titulo, empty: vazio, items: itens, more: mais }) => [
    titulo,
    ...vazio,
    ...itens.flatMap(({ lines: linhas, question: pergunta }) => ['•', ...linhas, ...pergunta]),
    ...(mais ? [mais] : []),
  ]),
  ...(pagina.notice ? [pagina.notice] : []),
  pagina.signature,
]
const desenhadas = (html: string) =>
  [
    ...html.matchAll(/<text x="([\d.]+)" y="([\d.]+)" font-size="([\d.]+)"[^>]*>([^<]*)<\/text>/g),
  ].map(([, x, y, tamanho, texto]) => ({
    x: Number(x),
    y: Number(y),
    tamanho: Number(tamanho),
    texto,
  }))

it('desenha todas as linhas da página, na ordem, uma vez cada', () => {
  const pagina = paginar(resumo([item('a', 'O roteiro ajudou.', 'Como vamos saber?')]))
  expect(desenhadas(htmlDaFolha(pagina)).map(({ texto }) => texto)).toEqual(linhasDa(pagina))
})

it('com registros demais, tudo fica dentro de uma folha, sem uma linha em cima da outra', () => {
  const itens = Array.from({ length: 300 }, (_, i) =>
    item(`${i}`, `${i} ${'Texto longo. '.repeat(40)}`),
  )
  const pagina = paginar(resumo(itens))
  const html = htmlDaFolha(pagina)
  const linhas = desenhadas(html)
  expect(linhas.map(({ texto }) => texto)).toEqual(linhasDa(pagina))
  expect(linhas.length).toBeGreaterThan(40)

  // Mais baixo que o A4 na mesma largura: o arredondamento do sistema não cria outra página.
  const [, largura, altura] = /viewBox="0 0 (\d+) (\d+)"/.exec(html)!.map(Number)
  expect(largura).toBe(PAGE.width)
  expect(altura).toBeLessThan(PAGE.height)
  for (const { y } of linhas) expect(y).toBeLessThanOrEqual(PAGE.height - PAGE.margin)

  const semMarcador = linhas.filter(({ texto }) => texto !== '•')
  for (const [i, { y, tamanho }] of semMarcador.entries())
    if (i > 0) expect(y - semMarcador[i - 1]!.y).toBeGreaterThanOrEqual(tamanho)
})

it('o texto da família nunca vira código', () => {
  const ataque = `</text></svg><script>fetch("//x.y")</script><img src=x onerror='a()'>&lt;b&gt;`
  const pagina = paginar(
    resumo([item('a', ataque, ataque)], {
      title: ataque,
      subtitle: ataque,
      signature: ataque,
      sections: [
        { id: 'worked', title: ataque, items: [item('b', ataque, ataque)], empty: ataque },
        { id: 'incidents', title: ataque, items: [], empty: ataque },
      ],
    }),
  )
  const html = htmlDaFolha(pagina)
  expect(html).not.toMatch(/<(script|img|b)\b/i)
  // As únicas marcas são as que a folha sempre tem.
  const marcas = (texto: string) =>
    new Set([...texto.matchAll(/<\/?([a-z]+)/gi)].map(([, nome]) => nome))
  expect(marcas(html)).toEqual(marcas(htmlDaFolha(paginar(resumo([])))))
  expect(html.match(/<\/svg>/g)).toHaveLength(1)

  const lido = (texto: string) =>
    texto
      .replaceAll('&lt;', '<')
      .replaceAll('&gt;', '>')
      .replaceAll('&quot;', '"')
      .replaceAll('&#39;', "'")
      .replaceAll('&amp;', '&')
  expect(desenhadas(html).map(({ texto }) => lido(texto!))).toEqual(linhasDa(pagina))
})

it('não busca nada fora do arquivo e barra scripts', () => {
  const html = htmlDaFolha(paginar(resumo([])))
  expect(html).not.toMatch(/https?:|<(script|link|img|iframe)\b|@import/i)
  const enderecos = [...html.matchAll(/url\((.{0,28})/g)].map(([, inicio]) => inicio)
  expect(enderecos).toEqual(Array(2).fill('data:font/woff2;base64,d09GM'))
  expect(html).toContain("default-src 'none'")
})
