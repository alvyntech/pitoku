import { describe, expect, it } from 'vitest'
import { DadosInvalidos } from './dados-invalidos'
import { prepararRegistro, type NovoRegistro, type Registro } from './registro'
import {
  montarResumo,
  SECOES_DO_RESUMO,
  textoDoResumo,
  type DadosDoResumo,
  type OpcoesDoResumo,
  type SecaoDoResumoId,
  type TextosDoResumo,
} from './resumo'

// Só o bastante para ver a regra. Os textos de verdade são conferidos em tests/resumo.test.ts.
const secao = (id: string) => ({ titulo: id, vazio: `${id} vazio` })
const textos: TextosDoResumo = {
  resumo: {
    titulo: 'Reunião',
    periodo: (inicio, fim) => `${inicio}/${fim}`,
    dia: (data, comAno) => (comAno ? data : data.slice(5)),
    secoes: {
      funcionou: secao('funcionou'),
      dias: secao('dias'),
      incidentes: secao('incidentes'),
      conversas: secao('conversas'),
      apoios: secao('apoios'),
      metas: secao('metas'),
    },
    diasCompletos: (n) => `${n} completos`,
    diasEncurtados: (n) => `${n} encurtados`,
    pedidosParaFicarEmCasa: (n) => `${n} pedidos`,
    horasInformadas: (n) => `${n} h somadas`,
    horasFora: (n) => `${n} h`,
    respondidaEm: (dia) => `respondida ${dia}`,
    respostaDoApoio: (resposta, n) => `${resposta} ${n}`,
    apoioSemResposta: 'sem marcação',
    assinatura: 'Família',
  },
  registro: {
    aguardando: 'Aguardando',
    tipos: {
      dia_completo: { titulo: 'Completo' },
      dia_encurtado: { titulo: 'Encurtado' },
      ficar_em_casa: { titulo: 'Casa' },
      incidente: { titulo: 'Incidente' },
      conversa: { titulo: 'Conversa' },
      funcionou: { titulo: 'Funcionou' },
    },
    papeis: {
      professor: 'Professor',
      professor_especializado: 'AEE',
      profissional_de_apoio: 'Apoio',
      direcao: 'Direção',
      coordenacao: 'Coordenação',
      secretaria: 'Secretaria',
      colega_a: 'Colega A',
      outro: 'Outro',
    },
    meios: {
      whatsapp: 'WhatsApp',
      email: 'E-mail',
      ligacao: 'Ligação',
      bilhete: 'Bilhete',
      reuniao: 'Reunião',
      pessoalmente: 'Pessoalmente',
    },
  },
  semana: { respostas: { sim: 'Sim', parte: 'Em parte', nao: 'Não', nao_sei: 'Não sei' } },
  plano: { metas: { pergunta: 'Como vamos saber?' } },
}

let n = 0
const registro = (novo: NovoRegistro, criadoEm = '2026-12-01T12:00:00.000Z'): Registro => ({
  id: `r${++n}`,
  perfilId: 'p1',
  criadoEm,
  ...prepararRegistro(novo),
})
const apoio = (id: string, arquivado = false) => ({
  id,
  perfilId: 'p1',
  texto: `Apoio ${id}`,
  arquivado,
})
const meta = (id: string, criterio: string | null, arquivada = false) => ({
  id,
  perfilId: 'p1',
  texto: `Meta ${id}`,
  criterio,
  arquivada,
})

const DEZEMBRO: OpcoesDoResumo = { inicio: '2026-12-01', fim: '2026-12-31' }
const montar = (dados: Partial<DadosDoResumo> = {}, opcoes = DEZEMBRO) =>
  montarResumo(
    {
      apelido: 'Léo',
      anoEscolar: '8º ano',
      registros: [],
      apoios: [],
      metas: [],
      revisoes: [],
      ...dados,
    },
    opcoes,
    textos,
  )
const itens = (id: SecaoDoResumoId, ...args: Parameters<typeof montar>) =>
  montar(...args).secoes.find((achada) => achada.id === id)!.itens
const linhas = (...args: Parameters<typeof itens>) => itens(...args).map(({ texto }) => texto)

describe('seções', () => {
  it('abre pelo que funcionou e segue sempre a mesma ordem', () => {
    expect(montar().secoes.map(({ id }) => id)).toEqual([...SECOES_DO_RESUMO])
    expect(SECOES_DO_RESUMO[0]).toBe('funcionou')
  })

  it('mostra só as ligadas, na ordem do documento, e nunca desliga a primeira', () => {
    const ids = (secoes: OpcoesDoResumo['secoes']) =>
      montar({}, { ...DEZEMBRO, secoes }).secoes.map(({ id }) => id)
    expect(ids(['metas', 'dias'])).toEqual(['funcionou', 'dias', 'metas'])
    expect(ids([])).toEqual(['funcionou'])
  })

  it('sem registros no período, mantém as seções e diz que estão vazias', () => {
    const antigo = registro({ tipo: 'funcionou', data: '2026-11-30', nota: 'De novembro' })
    const resumo = montar({ registros: [antigo] })
    expect(resumo.secoes.every((s) => s.itens.length === 0)).toBe(true)
    expect(textoDoResumo(resumo)).toBe(
      [
        'Reunião',
        'Léo · 8º ano · 2026-12-01/2026-12-31',
        ...SECOES_DO_RESUMO.flatMap((id) => ['', id, `${id} vazio`]),
        '',
        'Família',
      ].join('\n'),
    )
  })
})

describe('período', () => {
  it('inclui o primeiro e o último dia', () => {
    const registros = ['2026-11-30', '2026-12-01', '2026-12-31', '2027-01-01'].map((data) =>
      registro({ tipo: 'incidente', data, nota: 'x' }),
    )
    expect(linhas('incidentes', { registros })).toEqual(['12-31 · x', '12-01 · x'])
  })

  it('mostra o ano quando o período passa de um ano para outro', () => {
    const registros = [registro({ tipo: 'incidente', data: '2026-12-31', nota: 'x' })]
    const opcoes = { inicio: '2026-12-01', fim: '2027-01-31' }
    expect(linhas('incidentes', { registros }, opcoes)).toEqual(['2026-12-31 · x'])
  })

  it.each([
    ['ao contrário', '2026-12-31', '2026-12-01'],
    ['com um dia que não existe', '2026-02-30', '2026-12-01'],
  ])('recusa %s', (_caso, inicio, fim) => {
    expect(() => montar({}, { inicio, fim })).toThrow(DadosInvalidos)
  })
})

describe('registros', () => {
  it('vão do mais recente ao mais antigo, em qualquer ordem de chegada, sem mudar a lista', () => {
    const registros = [
      registro({ tipo: 'funcionou', data: '2026-12-02', nota: 'a' }),
      registro({ tipo: 'funcionou', data: '2026-12-09', nota: 'b' }, '2026-12-09T10:00:00.000Z'),
      registro({ tipo: 'funcionou', data: '2026-12-09', nota: 'c' }, '2026-12-09T11:00:00.000Z'),
    ]
    const antes = [...registros]
    const esperado = ['12-09 · c', '12-09 · b', '12-02 · a']
    expect(linhas('funcionou', { registros })).toEqual(esperado)
    expect(registros).toEqual(antes)
    expect(linhas('funcionou', { registros: registros.toReversed() })).toEqual(esperado)
  })

  it('traz o apoio que ajudou, mesmo que ele já tenha sido arquivado', () => {
    const registros = [
      registro({ tipo: 'funcionou', data: '2026-12-02', apoioId: 'a1', nota: 'x' }),
    ]
    expect(linhas('funcionou', { registros, apoios: [apoio('a1', true)] })).toEqual([
      '12-02 · Apoio a1 · x',
    ])
  })

  it('só com a data, diz o tipo', () => {
    const registros = [registro({ tipo: 'funcionou', data: '2026-12-02' })]
    expect(linhas('funcionou', { registros })).toEqual(['12-02 · Funcionou'])
  })

  it('leva o texto da família inteiro, em uma linha', () => {
    const registros = [registro({ tipo: 'incidente', data: '2026-12-02', nota: 'Um.\n\nDois.' })]
    expect(linhas('incidentes', { registros })).toEqual(['12-02 · Um. Dois.'])
  })

  it('os fatos de um registro não mudam quando o período passa a mostrar o ano', () => {
    const registros = [
      registro({ tipo: 'incidente', data: '2026-12-02', nota: 'x' }),
      registro({ tipo: 'dia_encurtado', data: '2026-12-03', horasFora: 1 }),
    ]
    const longo = { inicio: '2026-12-01', fim: '2027-01-31' }
    expect(linhas('incidentes', { registros }, longo)).not.toEqual(
      linhas('incidentes', { registros }),
    )
    const fatos = (id: SecaoDoResumoId, periodo?: typeof longo) =>
      itens(id, { registros }, periodo)
        .filter((item) => item.id !== 'contagem')
        .map((item) => item.fatos)
    for (const id of ['incidentes', 'dias'] as const) {
      expect(fatos(id)).toHaveLength(1)
      expect(fatos(id, longo)).toEqual(fatos(id))
    }
  })

  it('a mesma contagem em outro período é outro fato, nos dias e nos apoios', () => {
    const dados = {
      registros: [registro({ tipo: 'dia_completo', data: '2026-12-10' })],
      apoios: [apoio('a1')],
      revisoes: [{ apoioId: 'a1', semana: '2026-12-07', resposta: 'sim' as const }],
    }
    const longo = { inicio: '2026-10-01', fim: '2026-12-31' }
    for (const id of ['dias', 'apoios'] as const) {
      expect(linhas(id, dados, longo)).toEqual(linhas(id, dados))
      expect(itens(id, dados, longo)[0]!.fatos).not.toBe(itens(id, dados)[0]!.fatos)
    }
  })

  it('guarda o id de cada um, para a tela esconder um item', () => {
    const registros = [registro({ tipo: 'incidente', data: '2026-12-02' })]
    expect(itens('incidentes', { registros })[0]!.id).toBe(registros[0]!.id)
  })
})

describe('dias', () => {
  it('conta os dias, soma as horas e lista os encurtados, os pedidos e os completos com nota', () => {
    const registros = [
      registro({ tipo: 'dia_completo', data: '2026-12-01', nota: 'Ficou até o fim.' }),
      registro({ tipo: 'dia_completo', data: '2026-11-30', nota: 'De novembro' }),
      registro({ tipo: 'dia_completo', data: '2026-12-05' }),
      registro({ tipo: 'dia_encurtado', data: '2026-12-02', horasFora: 1.1 }),
      registro({ tipo: 'dia_encurtado', data: '2026-12-03', horasFora: 2.2, papel: 'direcao' }),
      registro({ tipo: 'ficar_em_casa', data: '2026-12-04', nota: 'Manutenção na sala.' }),
    ]
    expect(linhas('dias', { registros })).toEqual([
      '2 completos · 2 encurtados · 3.3 h somadas · 1 pedidos',
      '12-04 · Casa · Manutenção na sala.',
      '12-03 · Encurtado · Direção · 2.2 h',
      '12-02 · Encurtado · 1.1 h',
      '12-01 · Completo · Ficou até o fim.',
    ])
  })

  it('conta uma vez o dia registrado duas vezes', () => {
    const registros = [1, 2].map(() => registro({ tipo: 'dia_encurtado', data: '2026-12-02' }))
    expect(linhas('dias', { registros })[0]).toBe('1 encurtados')
  })
})

describe('conversas', () => {
  it('começam pelas que aguardam resposta', () => {
    const registros = [
      registro({
        tipo: 'conversa',
        data: '2026-12-09',
        meio: 'email',
        papel: 'professor',
        nota: 'x',
        respondidaEm: '2026-12-10',
      }),
      registro({ tipo: 'conversa', data: '2026-12-02', aguardandoResposta: true }),
    ]
    expect(linhas('conversas', { registros })).toEqual([
      'Aguardando · 12-02 · Conversa',
      '12-09 · respondida 12-10 · E-mail · Professor · x',
    ])
  })
})

describe('resposta de uma conversa', () => {
  it('mostra o ano quando chega em um ano diferente do da conversa', () => {
    const registros = [
      registro({ tipo: 'conversa', data: '2026-12-17', nota: 'x', respondidaEm: '2027-01-10' }),
    ]
    expect(linhas('conversas', { registros })).toEqual(['12-17 · respondida 2027-01-10 · x'])
  })
})

describe('apoios', () => {
  const revisao = (apoioId: string, semana: string, resposta: 'sim' | 'nao' | 'nao_sei') => ({
    apoioId,
    semana,
    resposta,
  })

  it('contam as semanas que tocam o período, na ordem das respostas', () => {
    const revisoes = [
      revisao('a1', '2026-11-23', 'sim'), // acaba em 29 de novembro
      revisao('a1', '2026-11-30', 'nao'), // acaba em 6 de dezembro
      revisao('a1', '2026-12-07', 'sim'),
      revisao('a1', '2026-12-28', 'sim'),
      revisao('a1', '2027-01-04', 'nao_sei'),
    ]
    expect(linhas('apoios', { apoios: [apoio('a1'), apoio('a2')], revisoes })).toEqual([
      'Apoio a1 · Sim 2, Não 1',
      'Apoio a2 · sem marcação',
    ])
  })

  it('um arquivado aparece só se tem resposta no período', () => {
    const apoios = [apoio('a1', true), apoio('a2', true)]
    const revisoes = [revisao('a1', '2026-12-07', 'sim'), revisao('a2', '2026-10-05', 'sim')]
    expect(linhas('apoios', { apoios, revisoes })).toEqual(['Apoio a1 · Sim 1'])
  })
})

describe('metas', () => {
  const metas = [
    meta('m1', 'Em 3 de 5'),
    meta('m2', null),
    meta('m3', null, true),
    meta('m4', 'x', true),
    meta('m5', null),
  ]

  it('toda meta ativa sem critério leva a pergunta, antes das outras', () => {
    expect(
      itens('metas', { metas }).map(({ id, texto, pergunta }) => [id, texto, pergunta]),
    ).toEqual([
      ['m2', 'Meta m2', 'Como vamos saber?'],
      ['m5', 'Meta m5', 'Como vamos saber?'],
      ['m1', 'Meta m1 · Em 3 de 5', null],
    ])
  })

  it('a pergunta vai também no texto completo', () => {
    expect(textoDoResumo(montar({ metas }))).toContain(
      '• Meta m2\n  Como vamos saber?\n• Meta m5\n  Como vamos saber?\n• Meta m1 · Em 3 de 5',
    )
  })
})
