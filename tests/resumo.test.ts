// O resumo com os textos e os termos de verdade. As regras são testadas ao lado delas, em src/domain/.
// Os casos vêm de docs/prototype/testes/resumo.cjs.
import { describe, expect, it } from 'vitest'

import { somarDias } from '@/domain/data'
import {
  alturaDaPagina,
  FOLHA,
  paginarResumo,
  type PaginaDoResumo,
} from '@/domain/pagina-do-resumo'
import { prepararRegistro, TIPOS_DE_REGISTRO, type NovoRegistro } from '@/domain/registro'
import { montarResumo, textoDoResumo, type DadosDoResumo } from '@/domain/resumo'
import { IDIOMAS } from '@/locales'
import { LOCALIDADES } from '@/localidades'
import { larguraNaFonte } from './apoio/medir'

const INICIO = '2026-11-24'
const FIM = '2026-12-21'
const PERGUNTA = 'Como vamos saber que esta meta foi alcançada?'

const registro = (novo: NovoRegistro, i: number) => ({
  id: `r${i}`,
  perfilId: 'p1',
  criadoEm: '2026-12-21T12:00:00.000Z',
  ...prepararRegistro(novo),
})

// O diário fictício do protótipo.
const exemplo: Omit<DadosDoResumo, 'anoEscolar'> = {
  apelido: 'Léo',
  registros: (
    [
      {
        tipo: 'funcionou',
        data: '2026-12-18',
        apoioId: 'a0',
        nota: 'Com o roteiro visual, começou a atividade por conta própria.',
      },
      {
        tipo: 'conversa',
        data: '2026-12-17',
        papel: 'professor',
        meio: 'whatsapp',
        aguardandoResposta: true,
        nota: 'Perguntei sobre o tempo extra na próxima prova.',
      },
      { tipo: 'dia_completo', data: '2026-12-16' },
      {
        tipo: 'dia_encurtado',
        data: '2026-12-15',
        horasFora: 2,
        papel: 'coordenacao',
        nota: 'Saiu após o almoço a pedido da escola.',
      },
      { tipo: 'incidente', data: '2026-12-10', nota: 'O sinal tocou durante a leitura.' },
      { tipo: 'ficar_em_casa', data: '2026-12-09', papel: 'direcao', nota: 'Sala em manutenção.' },
      { tipo: 'dia_completo', data: '2026-12-08' },
    ] satisfies NovoRegistro[]
  ).map(registro),
  metas: [
    { id: 'm0', texto: 'Começar as atividades', criterio: 'Em 3 de 5 vezes.', arquivada: false },
    { id: 'm1', texto: 'Participar das conversas em grupo', criterio: null, arquivada: false },
  ].map((meta) => ({ perfilId: 'p1', ...meta })),
  apoios: [
    { id: 'a0', texto: 'Roteiro visual das atividades', arquivado: false },
    { id: 'a1', texto: 'Tempo extra para as tarefas', arquivado: false },
  ].map((apoio) => ({ perfilId: 'p1', ...apoio })),
  revisoes: [
    { apoioId: 'a0', semana: '2026-12-14', resposta: 'sim' },
    { apoioId: 'a0', semana: '2026-12-07', resposta: 'parte' },
  ],
}

const vazio = { ...exemplo, registros: [], metas: [], apoios: [], revisoes: [] }

const excesso = (nota: string): typeof exemplo => ({
  ...exemplo,
  registros: [
    ...exemplo.registros,
    ...Array.from({ length: 380 }, (_, i) =>
      registro(
        {
          tipo: TIPOS_DE_REGISTRO[i % TIPOS_DE_REGISTRO.length]!,
          data: somarDias(FIM, -(i % 28)),
          nota: `${i} ${nota}`,
        },
        100 + i,
      ),
    ),
  ],
})

const casos = Object.entries(IDIOMAS).flatMap(([idioma, criar]) =>
  LOCALIDADES.map((localidade) => ({ idioma, criar, localidade, lugar: localidade.lugar })),
)

/** Cada linha da página, com o espaço que ela tem. */
function linhasDaPagina(pagina: PaginaDoResumo) {
  const util = FOLHA.largura - 2 * FOLHA.margem
  const { letra, recuo } = FOLHA
  const linha = (texto: string, tamanho: number, fonte = 'Inter 400', largura = util) => ({
    texto,
    ocupa: larguraNaFonte(fonte, texto) * tamanho,
    largura,
  })
  return [
    linha(pagina.titulo, letra.titulo, 'Inter 700'),
    ...pagina.subtitulo.map((texto) => linha(texto, letra.subtitulo)),
    ...pagina.secoes.flatMap((secao) => [
      linha(secao.titulo, letra.secao, 'Inter 700'),
      ...[
        ...secao.vazio,
        ...secao.itens.flatMap(({ linhas, pergunta }) => [...linhas, ...pergunta]),
        ...(secao.mais ? [secao.mais] : []),
      ].map((texto) => linha(texto, letra.corpo, 'Inter 400', util - recuo)),
    ]),
    ...(pagina.aviso ? [linha(pagina.aviso, letra.rodape)] : []),
    linha(pagina.assinatura, letra.rodape),
  ]
}

describe.each(casos)('resumo em $idioma com os termos de $lugar', ({ criar, localidade }) => {
  const textos = criar(localidade.termos)
  const montar = (dados: Omit<DadosDoResumo, 'anoEscolar'>) =>
    montarResumo(
      { ...dados, anoEscolar: localidade.anosEscolares[8]! },
      { inicio: INICIO, fim: FIM },
      textos,
    )
  const paginar = (dados: Omit<DadosDoResumo, 'anoEscolar'>) =>
    paginarResumo(montar(dados), textos.resumo)

  it('abre por “O que funcionou”, cabe inteiro e leva a pergunta', () => {
    const pagina = paginar(exemplo)
    expect(pagina.secoes[0]!.titulo).toBe('O que funcionou')
    expect(pagina.aviso).toBeNull()
    expect(pagina.titulo).toContain(localidade.termos.rotuloDoPlano)
    expect(textoDoResumo(montar(exemplo)).split(PERGUNTA)).toHaveLength(2)
    expect(textoDoResumo(montar(exemplo))).toContain('Aguardando resposta · 17/12 · WhatsApp')
  })

  it('sem registros, abre por “O que funcionou” e diz que ainda não há exemplos', () => {
    const [primeira] = paginar(vazio).secoes
    expect(primeira).toMatchObject({ titulo: 'O que funcionou', itens: [] })
    expect(primeira!.vazio[0]).toContain('Ainda não')
  })

  it.each([
    ['comum', 'Texto de exemplo. '.repeat(49)],
    ['com letras largas', 'MWM@ WM% — '.repeat(60)],
    ['com letras estreitas', 'il. í; '.repeat(200)],
    ['com acentos', 'ação útil não é só ÀÉÎÕÜ '.repeat(40)],
  ])('com 387 registros de texto %s, cabe em uma folha e avisa', (_caso, nota) => {
    const dados = excesso(nota)
    const pagina = paginar(dados)
    expect(alturaDaPagina(pagina)).toBeLessThanOrEqual(FOLHA.altura)
    expect(pagina.fora).toBeGreaterThan(300)
    expect(pagina.aviso).toContain(`${pagina.fora} itens ficaram fora`)
    for (const { texto, ocupa, largura } of linhasDaPagina(pagina))
      expect(ocupa, texto).toBeLessThanOrEqual(largura)

    const completo = textoDoResumo(montar(dados))
    for (const { nota: escrita, tipo } of dados.registros)
      if (escrita && tipo !== 'dia_completo') expect(completo).toContain(escrita)
  })

  it('o que o app escreve não tem nota, conclusão nem acusação', () => {
    const doApp = [exemplo, vazio, excesso('Fato.')]
      .flatMap((dados) => {
        const { aviso, secoes } = paginar(dados)
        return [textoDoResumo(montar(dados)), aviso, ...secoes.map(({ mais }) => mais)]
      })
      .join('\n')
    expect(doApp).not.toMatch(
      /%|\d\s*\/\s*\d+ (apoios|dias)|\bnota\b|pontua|média|índice|descumpr|irregular|ilegal|viol|culpa|atrasad|ignorad|não respondeu|denúncia|melhor|pior|deveria/i,
    )
  })
})

describe('aviso', () => {
  const { aviso } = IDIOMAS['pt-BR'](LOCALIDADES[0]!.termos).resumo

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
