// O resumo com os textos e os termos de verdade. As regras são testadas ao lado delas, em src/domain/.
// Os casos vêm de docs/prototype/testes/resumo.cjs.
import { describe, expect, it } from 'vitest'

import { addDays } from '@/domain/date'
import { pageHeight, PAGE, paginateSummary, type SummaryPage } from '@/domain/summary-page'
import { prepareEntry, ENTRY_TYPES, type NewEntry } from '@/domain/entry'
import { buildSummary, summaryText, type SummaryData } from '@/domain/summary'
import { LANGUAGES } from '@/locales'
import { LOCALIDADES } from '@/localidades'
import { larguraNaFonte } from './apoio/medir'

const INICIO = '2026-11-24'
const FIM = '2026-12-21'
const PERGUNTA = 'Como vamos saber que esta meta foi alcançada?'

const registro = (novo: NewEntry, i: number) => ({
  id: `r${i}`,
  profileId: 'p1',
  createdAt: '2026-12-21T12:00:00.000Z',
  ...prepareEntry(novo),
})

// O diário fictício do protótipo.
const exemplo: Omit<SummaryData, 'grade'> = {
  nickname: 'Léo',
  entries: (
    [
      {
        type: 'worked',
        date: '2026-12-18',
        supportId: 'a0',
        note: 'Com o roteiro visual, começou a atividade por conta própria.',
      },
      {
        type: 'chat',
        date: '2026-12-17',
        role: 'teacher',
        channel: 'whatsapp',
        waiting: true,
        note: 'Perguntei sobre o tempo extra na próxima prova.',
      },
      { type: 'full_day', date: '2026-12-16' },
      {
        type: 'short_day',
        date: '2026-12-15',
        hoursOut: 2,
        role: 'coordinator',
        note: 'Saiu após o almoço a pedido da escola.',
      },
      { type: 'incident', date: '2026-12-10', note: 'O sinal tocou durante a leitura.' },
      { type: 'stay_home', date: '2026-12-09', role: 'principal', note: 'Sala em manutenção.' },
      { type: 'full_day', date: '2026-12-08' },
    ] satisfies NewEntry[]
  ).map(registro),
  goals: [
    { id: 'm0', text: 'Começar as atividades', criterion: 'Em 3 de 5 vezes.', archived: false },
    { id: 'm1', text: 'Participar das conversas em grupo', criterion: null, archived: false },
  ].map((meta) => ({ profileId: 'p1', ...meta })),
  supports: [
    { id: 'a0', text: 'Roteiro visual das atividades', archived: false },
    { id: 'a1', text: 'Tempo extra para as tarefas', archived: false },
  ].map((apoio) => ({ profileId: 'p1', ...apoio })),
  reviews: [
    { supportId: 'a0', week: '2026-12-14', answer: 'yes' },
    { supportId: 'a0', week: '2026-12-07', answer: 'partly' },
  ],
}

const vazio = { ...exemplo, entries: [], goals: [], supports: [], reviews: [] }

const excesso = (nota: string): typeof exemplo => ({
  ...exemplo,
  entries: [
    ...exemplo.entries,
    ...Array.from({ length: 380 }, (_, i) =>
      registro(
        {
          type: ENTRY_TYPES[i % ENTRY_TYPES.length]!,
          date: addDays(FIM, -(i % 28)),
          note: `${i} ${nota}`,
        },
        100 + i,
      ),
    ),
  ],
})

const casos = Object.entries(LANGUAGES).flatMap(([idioma, criar]) =>
  LOCALIDADES.map((localidade) => ({ idioma, criar, localidade, lugar: localidade.place })),
)

/** Cada linha da página, com o espaço que ela tem. */
function linhasDaPagina(pagina: SummaryPage) {
  const util = PAGE.width - 2 * PAGE.margin
  const { fontSize: letra, indent: recuo } = PAGE
  const linha = (texto: string, tamanho: number, fonte = 'Inter 400', largura = util) => ({
    texto,
    ocupa: larguraNaFonte(fonte, texto) * tamanho,
    largura,
  })
  return [
    linha(pagina.title, letra.title, 'Inter 700'),
    ...pagina.subtitle.map((texto) => linha(texto, letra.subtitle)),
    ...pagina.sections.flatMap((secao) => [
      linha(secao.title, letra.section, 'Inter 700'),
      ...[
        ...secao.empty,
        ...secao.items.flatMap(({ lines: linhas, question: pergunta }) => [...linhas, ...pergunta]),
        ...(secao.more ? [secao.more] : []),
      ].map((texto) => linha(texto, letra.body, 'Inter 400', util - recuo)),
    ]),
    ...(pagina.notice ? [linha(pagina.notice, letra.footer)] : []),
    linha(pagina.signature, letra.footer),
  ]
}

describe.each(casos)('resumo em $idioma com os termos de $lugar', ({ criar, localidade }) => {
  const textos = criar(localidade.terms)
  const montar = (dados: Omit<SummaryData, 'grade'>) =>
    buildSummary({ ...dados, grade: localidade.grades[8]! }, { start: INICIO, end: FIM }, textos)
  const paginar = (dados: Omit<SummaryData, 'grade'>) =>
    paginateSummary(montar(dados), textos.summary)

  it('abre por “O que funcionou”, cabe inteiro e leva a pergunta', () => {
    const pagina = paginar(exemplo)
    expect(pagina.sections[0]!.title).toBe('O que funcionou')
    expect(pagina.notice).toBeNull()
    expect(pagina.title).toContain(localidade.terms.planLabel)
    expect(summaryText(montar(exemplo)).split(PERGUNTA)).toHaveLength(2)
    expect(summaryText(montar(exemplo))).toContain('Aguardando resposta · 17/12 · WhatsApp')
  })

  it('sem registros, abre por “O que funcionou” e diz que ainda não há exemplos', () => {
    const [primeira] = paginar(vazio).sections
    expect(primeira).toMatchObject({ title: 'O que funcionou', items: [] })
    expect(primeira!.empty[0]).toContain('Ainda não')
  })

  it.each([
    ['comum', 'Texto de exemplo. '.repeat(49)],
    ['com letras largas', 'MWM@ WM% — '.repeat(60)],
    ['com letras estreitas', 'il. í; '.repeat(200)],
    ['com acentos', 'ação útil não é só ÀÉÎÕÜ '.repeat(40)],
  ])('com 387 registros de texto %s, cabe em uma folha e avisa', (_caso, nota) => {
    const dados = excesso(nota)
    const pagina = paginar(dados)
    expect(pageHeight(pagina)).toBeLessThanOrEqual(PAGE.height)
    expect(pagina.omitted).toBeGreaterThan(300)
    expect(pagina.notice).toContain(`${pagina.omitted} itens ficaram fora`)
    for (const { texto, ocupa, largura } of linhasDaPagina(pagina))
      expect(ocupa, texto).toBeLessThanOrEqual(largura)

    const completo = summaryText(montar(dados))
    for (const { note: escrita } of dados.entries) if (escrita) expect(completo).toContain(escrita)
  })

  it('o que o app escreve não tem nota, conclusão nem acusação', () => {
    const doApp = [exemplo, vazio, excesso('Fato.')]
      .flatMap((dados) => {
        const { notice: aviso, sections: secoes } = paginar(dados)
        return [summaryText(montar(dados)), aviso, ...secoes.map(({ more: mais }) => mais)]
      })
      .join('\n')
    expect(doApp).not.toMatch(
      /%|\d\s*\/\s*\d+ (apoios|dias)|\bnota\b|pontua|média|índice|descumpr|irregular|ilegal|viol|culpa|atrasad|ignorad|não respondeu|denúncia|melhor|pior|deveria/i,
    )
  })
})

describe('aviso', () => {
  const { notice: aviso } = LANGUAGES['pt-BR'](LOCALIDADES[0]!.terms).summary

  it.each([
    [1, 0, '1 item ficou fora desta página. O texto completo traz tudo.'],
    [2, 0, '2 itens ficaram fora desta página. O texto completo traz tudo.'],
    [0, 1, '1 item aparece só em parte. O texto completo traz tudo.'],
    [
      12,
      3,
      '12 itens ficaram fora desta página e 3 aparecem só em parte. O texto completo traz tudo.',
    ],
  ])('com %i fora e %i em parte', (fora, emParte, esperado) => {
    expect(aviso(fora, emParte)).toBe(esperado)
  })
})
