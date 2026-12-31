import { describe, expect, it } from 'vitest'
import { alturaDaPagina, FOLHA, paginarResumo } from './pagina-do-resumo'
import { SECOES_DO_RESUMO, type ItemDoResumo, type Resumo, type SecaoDoResumoId } from './resumo'

const textos = {
  mais: (n: number) => `mais ${n}`,
  aviso: (fora: number, emParte: number) => `${fora} fora, ${emParte} em parte`,
}
const LONGO = 'Texto de exemplo com muitas palavras. '.repeat(60)
const PERGUNTA = 'Como vamos saber?'

const lista = (
  prefixo: string,
  n: number,
  texto = 'Um fato.',
  outros: Partial<ItemDoResumo> = {},
): ItemDoResumo[] =>
  Array.from({ length: n }, (_, i) => ({
    id: `${prefixo}${i}`,
    texto,
    fatos: texto,
    pergunta: null,
    prioritario: false,
    ...outros,
  }))
const emAberto = (n: number, texto: string) =>
  lista('m', n, texto, { pergunta: PERGUNTA, prioritario: true })

const resumoCom = (itens: Partial<Record<SecaoDoResumoId, ItemDoResumo[]>>): Resumo => ({
  titulo: 'Reunião',
  subtitulo: 'Léo',
  secoes: SECOES_DO_RESUMO.map((id) => ({
    id,
    titulo: id,
    vazio: 'Nada.',
    itens: itens[id] ?? [],
  })),
  assinatura: 'Família',
})
const paginar = (itens: Parameters<typeof resumoCom>[0]) => paginarResumo(resumoCom(itens), textos)
const secao = (pagina: ReturnType<typeof paginar>, id: SecaoDoResumoId) =>
  pagina.secoes.find((achada) => achada.id === id)!

const cheio = (texto: string) => ({
  funcionou: lista('f', 60, texto),
  dias: [...lista('contagem', 1, '9 dias', { prioritario: true }), ...lista('d', 120, texto)],
  incidentes: lista('i', 60, texto),
  conversas: lista('c', 60, texto),
  apoios: lista('a', 30, texto),
  metas: [...emAberto(3, texto), ...lista('n', 30, texto)],
})

describe('quando cabe tudo', () => {
  it('traz tudo, sem aviso', () => {
    const pagina = paginar({ funcionou: lista('f', 3), metas: emAberto(1, 'Meta') })
    expect(pagina).toMatchObject({ fora: 0, emParte: 0, aviso: null })
    expect(secao(pagina, 'funcionou').itens.map(({ id }) => id)).toEqual(['f0', 'f1', 'f2'])
    expect(secao(pagina, 'metas').itens[0]).toMatchObject({
      linhas: ['Meta'],
      pergunta: [PERGUNTA],
    })
    expect(secao(pagina, 'incidentes')).toMatchObject({ itens: [], vazio: ['Nada.'], mais: null })
  })

  it('não corta um texto longo se há espaço para ele', () => {
    const texto = 'Texto de exemplo com muitas palavras. '.repeat(12).trim()
    const [item] = secao(paginar({ incidentes: lista('i', 1, texto) }), 'incidentes').itens
    expect(item!.linhas.length).toBeGreaterThan(3)
    expect(item!.linhas.join(' ')).toBe(texto)
  })

  it('sem nada no período, cabe e continua com todas as seções', () => {
    const pagina = paginar({})
    expect(pagina.secoes.map(({ id }) => id)).toEqual([...SECOES_DO_RESUMO])
    expect(pagina.aviso).toBeNull()
    expect(alturaDaPagina(pagina)).toBeLessThanOrEqual(FOLHA.altura)
  })
})

describe('quando não cabe tudo', () => {
  it.each([
    ['curtos', 'Um fato.'],
    ['longos', LONGO],
    ['sem espaços', 'a'.repeat(3000)],
    ['em outro alfabeto', 'ユ'.repeat(800)],
  ])('com textos %s, usa uma folha quase cheia', (_caso, texto) => {
    const altura = alturaDaPagina(paginar(cheio(texto)))
    expect(altura).toBeLessThanOrEqual(FOLHA.altura)
    expect(altura).toBeGreaterThan(FOLHA.altura - 5 * FOLHA.linha)
  })

  it('conta o que ficou fora, na seção e na página', () => {
    const itens = cheio(LONGO)
    const pagina = paginar(itens)
    for (const { id, itens: dentro, fora, mais } of pagina.secoes) {
      expect(dentro.length + fora).toBe(itens[id].length)
      expect(mais).toBe(fora > 0 ? `mais ${fora}` : null)
    }
    const dentro = pagina.secoes.flatMap((s) => s.itens)
    const total = Object.values(itens).flat().length
    expect(pagina.fora).toBe(total - dentro.length)
    expect(pagina.emParte).toBe(dentro.filter(({ linhas }) => linhas.at(-1)!.endsWith('…')).length)
    expect(pagina.emParte).toBeGreaterThan(0)
    expect(pagina.aviso).toBe(`${pagina.fora} fora, ${pagina.emParte} em parte`)
  })

  it('avisa também quando só um texto foi cortado', () => {
    expect(paginar({ incidentes: lista('i', 1, LONGO.repeat(3)) })).toMatchObject({
      fora: 0,
      emParte: 1,
      aviso: '0 fora, 1 em parte',
    })
  })

  it('usa as linhas que sobram para mostrar mais dos textos cortados', () => {
    const cheia = FOLHA.altura - FOLHA.linha
    const uma = paginar({ incidentes: lista('i', 1, LONGO.repeat(3)) })
    expect(alturaDaPagina(uma)).toBeGreaterThan(cheia)
    expect(alturaDaPagina(uma)).toBeLessThanOrEqual(FOLHA.altura)

    const varias = paginar({
      incidentes: lista('i', 2, LONGO.repeat(3)),
      conversas: [...lista('c', 1), ...lista('d', 1, LONGO.repeat(3))],
    })
    expect(alturaDaPagina(varias)).toBeGreaterThan(cheia)
    expect(alturaDaPagina(varias)).toBeLessThanOrEqual(FOLHA.altura)
    const cortados = varias.secoes.flatMap(({ itens }) => itens).filter(({ emParte }) => emParte)
    const linhas = cortados.map((item) => item.linhas.length)
    expect(linhas).toHaveLength(3)
    expect(Math.max(...linhas) - Math.min(...linhas)).toBeLessThanOrEqual(1)
  })

  it('não pula itens no meio da seção', () => {
    for (const { id, itens } of paginar(cheio('Um fato.')).secoes)
      expect(itens.map((item) => item.id)).toEqual(
        cheio('')
          [id].slice(0, itens.length)
          .map((item) => item.id),
      )
  })

  it('mantém um exemplo do que funcionou, a contagem e todas as perguntas', () => {
    const pagina = paginar(cheio(LONGO))
    expect(pagina.secoes[0]!.itens[0]!.id).toBe('f0')
    expect(secao(pagina, 'dias').itens[0]!.id).toBe('contagem0')
    const perguntas = secao(pagina, 'metas').itens.filter(({ pergunta }) => pergunta.length > 0)
    expect(perguntas.map(({ id }) => id)).toEqual(['m0', 'm1', 'm2'])
  })

  it('encurta os textos antes de deixar uma meta em aberto fora', () => {
    const pagina = paginar({ ...cheio(LONGO), metas: emAberto(9, LONGO) })
    expect(secao(pagina, 'metas')).toMatchObject({ fora: 0 })
    expect(alturaDaPagina(pagina)).toBeLessThanOrEqual(FOLHA.altura)
  })

  it('com metas demais para uma folha, conta as que ficaram fora', () => {
    const pagina = paginar({ ...cheio(LONGO), metas: emAberto(80, LONGO) })
    const { itens, fora } = secao(pagina, 'metas')
    expect(fora).toBe(80 - itens.length)
    expect(itens.every(({ pergunta }) => pergunta[0] === PERGUNTA)).toBe(true)
    expect(pagina.secoes[0]!.itens).toHaveLength(1)
    expect(alturaDaPagina(pagina)).toBeLessThanOrEqual(FOLHA.altura)
  })

  it('dá sempre o mesmo resultado, sem mudar o resumo', () => {
    const resumo = resumoCom(cheio(LONGO))
    const antes = JSON.stringify(resumo)
    expect(paginarResumo(resumo, textos)).toEqual(paginarResumo(resumo, textos))
    expect(JSON.stringify(resumo)).toBe(antes)
  })
})
