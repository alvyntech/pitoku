import { act, useEffect } from 'react'
import type { TestInstance } from 'test-renderer'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { aberturas } from '../../../tests/apoio/datetimepicker'
import { larguraDe, medir } from '../../../tests/apoio/medir'
import { mudarEstadoDoApp, Platform, sistema } from '../../../tests/apoio/react-native'
import { achar, estiloDe, renderizar, textoDe, tocar, todos } from '../../../tests/apoio/renderizar'
import type { Conexao } from '@/data/banco/conexao'
import { conexaoDeTeste } from '@/data/banco/conexao-de-teste'
import { migrar } from '@/data/banco/migrar'
import { criarRepositorios, type Repositorios } from '@/data/repositorios'
import { instanteDe } from '@/domain/data'
import { FOLHA } from '@/domain/pagina-do-resumo'
import type { NovoRegistro } from '@/domain/registro'
import { LocalidadeProvider } from '@/features/localidade/LocalidadeProvider'
import { htmlDaFolha } from './htmlDaFolha'
import { TelaReuniao } from './TelaReuniao'

// A tela sobre um SQLite de verdade. A navegação e o calendário do sistema são de mentira.
const app = vi.hoisted(() => ({
  navigate: () => {},
  foco: undefined as undefined | (() => void),
  repositorios: undefined as unknown,
  perfil: { id: '', apelido: 'Léo', anoEscolar: 8 },
}))
vi.mock('expo-router', () => ({
  useRouter: () => app,
  usePreventRemove: () => {},
  useFocusEffect: (efeito: () => void) => {
    app.foco = efeito
    useEffect(efeito, [efeito])
  },
}))
const compartilharPdf = vi.hoisted(() => vi.fn())
const setStringAsync = vi.hoisted(() => vi.fn())
vi.mock('./pdf', () => ({ compartilharPdf }))
vi.mock('expo-clipboard', () => ({ setStringAsync }))
vi.mock('@/features/banco/useRepositorios', () => ({ useRepositorios: () => app.repositorios }))
vi.mock('@/features/perfil/PortaDoPerfil', () => ({ usePerfil: () => app.perfil }))

let conexao: Conexao
let repositorios: Repositorios

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 21, 15) })
  conexao = conexaoDeTeste()
  await migrar(conexao)
  let ultimoId = 0
  repositorios = criarRepositorios(conexao, {
    novoId: () => `id-${++ultimoId}`,
    agora: () => new Date(),
  })
  const { id } = await repositorios.perfis.criar({
    apelido: 'Léo',
    anoEscolar: 8,
    localidade: 'br',
  })
  app.perfil = { id, apelido: 'Léo', anoEscolar: 8 }
  app.repositorios = repositorios
  aberturas.length = 0
  compartilharPdf.mockReset().mockResolvedValue(undefined)
  setStringAsync.mockReset().mockResolvedValue(true)
  Object.assign(sistema, { fontScale: 1, largura: 390, anuncios: [], alertas: [], focos: [] })
  Platform.OS = 'ios'
})
afterEach(() => vi.useRealTimers())

// O banco de teste responde em outra volta do laço de eventos.
const esperar = () => act(async () => new Promise<void>((seguir) => setTimeout(seguir, 20)))
async function abrir() {
  const tela = await renderizar(
    <LocalidadeProvider>
      <TelaReuniao />
    </LocalidadeProvider>,
  )
  await esperar()
  return tela
}

const criar = (novo: NovoRegistro) => repositorios.registros.criar(app.perfil.id, novo)
const criarExemplos = async () => {
  await criar({ tipo: 'funcionou', data: '2026-12-18', nota: 'O roteiro ajudou.' })
  await criar({ tipo: 'incidente', data: '2026-12-10', nota: 'O sinal tocou.' })
  await criar({ tipo: 'incidente', data: '2026-10-05', nota: 'Sala trocada.' })
  await criar({ tipo: 'incidente', data: '2025-11-03', nota: 'Do ano passado.' })
  await criar({ tipo: 'dia_completo', data: '2026-12-16' })
  await repositorios.metas.criar(app.perfil.id, { texto: 'Participar em grupo', criterio: null })
}

const tocarEm = (tela: TestInstance, nome: string) => tocar(tela, 'Pressable', nome)
const temBotao = (tela: TestInstance, nome: string) =>
  todos(tela, 'Pressable').some((no) => (no.props.accessibilityLabel ?? textoDe(no)) === nome)
/** A folha é o único lugar em que a letra não segue o sistema. */
const linhas = (tela: TestInstance) =>
  todos(tela, 'Text').filter((no) => no.props.allowFontScaling === false)
const folha = (tela: TestInstance) => linhas(tela).map(textoDe).join('\n')
const papel = (tela: TestInstance) =>
  todos(tela, 'View').find((no) => estiloDe(no).overflow === 'hidden' && !!estiloDe(no).height)!
const escolherPeriodo = async (tela: TestInstance, atual: string, novo: string) => {
  await tocarEm(tela, `${atual}. Período`)
  await tocar(todos(tela, 'Modal')[0]!, 'Pressable', novo)
}
const escrever = (tela: TestInstance, texto: string) =>
  act(async () =>
    (todos(tela, 'TextInput')[0]!.props.onChangeText as (valor: string) => void)(texto),
  )
const editar = async (tela: TestInstance, item: string, texto: string) => {
  await tocarEm(tela, `Editar: ${item}`)
  await escrever(tela, texto)
  await tocarEm(tela, 'Usar no resumo')
}

/** Tudo o que está no banco, de todas as tabelas. */
async function diarioInteiro() {
  const tabelas = await conexao.getAllAsync<{ name: string }>(
    "SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name",
    [],
  )
  const linhasDe = tabelas.map(async ({ name }) => [
    name,
    await conexao.getAllAsync(`SELECT * FROM "${name}" ORDER BY rowid`, []),
  ])
  return Promise.all(linhasDe)
}

describe('a prévia', () => {
  it('abre com as últimas 4 semanas, todas as seções e “O que funcionou” primeiro', async () => {
    await criarExemplos()
    const tela = await abrir()
    expect(folha(tela)).toContain('Léo · 8º ano · 24/11/2026 a 21/12/2026')
    expect(folha(tela)).toContain('18/12 · O roteiro ajudou.')
    expect(folha(tela)).toContain('Como vamos saber que esta meta foi alcançada?')
    expect(folha(tela)).not.toContain('Sala trocada.')
    expect(textoDe(linhas(tela).find((no) => textoDe(no).includes('funcionou'))!)).toBe(
      'O que funcionou',
    )
    expect(textoDe(tela)).toContain('Tudo coube em uma página.')
    expect(sistema.anuncios).toEqual([])
  })

  it('sem nada no diário, ainda mostra a folha e nenhum item para ajustar', async () => {
    const tela = await abrir()
    expect(folha(tela)).toContain('Ainda não há exemplos registrados neste período.')
    expect(textoDe(tela)).not.toContain('Itens do resumo')
  })

  it('muda na hora com o período, sem ler o banco de novo, e anuncia', async () => {
    await criarExemplos()
    const tela = await abrir()
    const listar = vi.spyOn(repositorios.registros, 'listar')
    await escolherPeriodo(tela, 'Últimas 4 semanas', 'Últimas 12 semanas')
    expect(folha(tela)).toContain('29/09/2026 a 21/12/2026')
    expect(folha(tela)).toContain('05/10 · Sala trocada.')
    await escolherPeriodo(tela, 'Últimas 12 semanas', 'Este ano, desde janeiro')
    expect(folha(tela)).toContain('01/01/2026 a 21/12/2026')
    expect(listar).not.toHaveBeenCalled()
    expect(sistema.anuncios).toEqual([
      '29/09/2026 a 21/12/2026. Tudo coube em uma página.',
      '01/01/2026 a 21/12/2026. Tudo coube em uma página.',
    ])
  })

  it('aceita datas próprias, sem deixar o começo passar do fim nem o fim passar de hoje', async () => {
    Platform.OS = 'android'
    await criarExemplos()
    const tela = await abrir()
    await escolherPeriodo(tela, 'Últimas 4 semanas', 'Escolher as datas')
    expect(folha(tela)).toContain('24/11/2026 a 21/12/2026')

    await tocarEm(tela, 'De terça-feira, 24 de novembro')
    expect(aberturas[0]!.maximumDate).toEqual(instanteDe('2026-12-21'))
    await act(async () => aberturas[0]!.onValueChange(null, instanteDe('2025-11-01')))
    await tocarEm(tela, 'Até segunda-feira, 21 de dezembro')
    expect(aberturas[1]!.minimumDate).toEqual(instanteDe('2025-11-01'))
    expect(aberturas[1]!.maximumDate).toEqual(instanteDe('2026-12-21'))
    await act(async () => aberturas[1]!.onValueChange(null, instanteDe('2025-11-30')))

    expect(folha(tela)).toContain('01/11/2025 a 30/11/2025')
    expect(folha(tela)).toContain('03/11 · Do ano passado.')
    expect(folha(tela)).not.toContain('O sinal tocou.')
  })

  it('muda na hora com as seções, e a primeira não pode ser desligada', async () => {
    await criarExemplos()
    const tela = await abrir()
    await tocarEm(tela, 'Todas as seções. O que incluir')
    const opcoes = todos(todos(tela, 'Modal')[0]!, 'Pressable').filter(
      (no) => no.props.accessibilityRole === 'checkbox',
    )
    expect(opcoes.map(textoDe)).toEqual([
      'Dias na escola',
      'Incidentes',
      'Conversas com a escola',
      'Apoios',
      'Metas e perguntas',
    ])
    await tocarEm(tela, 'Incidentes')
    expect(folha(tela)).not.toContain('O sinal tocou.')
    expect(folha(tela)).not.toContain('Incidentes')
    for (const outra of opcoes.map(textoDe).filter((nome) => nome !== 'Incidentes'))
      await tocarEm(tela, outra)
    expect(folha(tela)).toContain('O que funcionou')
    expect(folha(tela)).not.toContain('Metas e perguntas')
    await tocarEm(tela, 'Incidentes')
    expect(folha(tela)).toContain('O sinal tocou.')
    achar(tela, 'Pressable', '2 de 6 seções. O que incluir')
  })

  it('acompanha o diário quando a pessoa volta para a aba ou para o app', async () => {
    const tela = await abrir()
    await criar({ tipo: 'funcionou', data: '2026-12-20', nota: 'A pausa ajudou.' })
    await act(async () => app.foco!())
    await esperar()
    expect(folha(tela)).toContain('20/12 · A pausa ajudou.')

    vi.setSystemTime(new Date(2026, 11, 22, 8))
    await act(async () => mudarEstadoDoApp('active'))
    await esperar()
    expect(folha(tela)).toContain('25/11/2026 a 22/12/2026')
  })

  it('se não der para ler, avisa, não mostra folha nenhuma e deixa tentar de novo', async () => {
    await criarExemplos()
    vi.spyOn(repositorios.metas, 'listar').mockRejectedValueOnce(new Error('ilegível'))
    const tela = await abrir()
    expect(textoDe(tela)).toContain('Não foi possível montar o resumo agora. Nada foi apagado.')
    expect(linhas(tela)).toEqual([])
    await tocarEm(tela, 'Tentar de novo')
    await esperar()
    expect(folha(tela)).toContain('O roteiro ajudou.')
    expect(textoDe(tela)).not.toContain('Não foi possível')
  })
})

describe('a folha', () => {
  const NOTA = 'Texto de exemplo com ação e pausa. '.repeat(12)
  const encher = async (quantos = 60) => {
    for (let i = 0; i < quantos; i++)
      await criar({ tipo: 'incidente', data: '2026-12-10', nota: `Fato ${i}. ${NOTA}` })
  }

  it.each([
    [320, 1, false],
    [390, 1, false],
    [390, 2, false],
    [390, 2, true],
    [1024, 1, false],
  ])(
    'em %i com letra %i (ampliada: %s), cabe em um A4 e não corta linha',
    async (largura, fontScale, ampliar) => {
      Object.assign(sistema, { largura, fontScale })
      await encher()
      const tela = await abrir()
      if (ampliar) await tocarEm(tela, 'Ampliar a folha')
      const a4 = papel(tela)
      const caixaDe = medir(a4, {
        largura: estiloDe(a4).width as number,
        altura: estiloDe(a4).height as number,
      })
      const { direita, base } = caixaDe(a4)
      expect(base / direita).toBeCloseTo(FOLHA.altura / FOLHA.largura, 2)
      if (!ampliar) expect(direita).toBeLessThanOrEqual(largura)
      const margem = (FOLHA.margem * direita) / FOLHA.largura

      const caixas = linhas(tela).map((no) => ({ no, ...caixaDe(no) }))
      expect(caixas.length).toBeGreaterThan(30)
      let anterior = 0
      for (const { no, esquerda, topo, base: fim } of caixas) {
        expect(esquerda + larguraDe(textoDe(no), no), textoDe(no)).toBeLessThanOrEqual(
          direita - margem + 1,
        )
        // O Yoga arredonda cada caixa para um ponto inteiro.
        expect(fim).toBeLessThanOrEqual(base - margem + 2)
        // O marcador e o texto dele começam juntos. Fora isso, cada linha vem abaixo da outra.
        expect(topo).toBeGreaterThanOrEqual(anterior - 1)
        anterior = topo
      }
    },
  )

  it('ampliada, a letra fica do tamanho da do app e segue o ajuste do sistema', async () => {
    sistema.fontScale = 2
    await criarExemplos()
    const tela = await abrir()
    const tamanho = () =>
      estiloDe(linhas(tela).find((no) => textoDe(no).includes('O roteiro ajudou.'))!).fontSize
    expect(tamanho()).toBeLessThan(11)
    await tocarEm(tela, 'Ampliar a folha')
    expect(tamanho()).toBeCloseTo(32)
    await tocarEm(tela, 'Ver a folha inteira')
    expect(tamanho()).toBeLessThan(11)
  })

  it('o leitor de tela lê cada seção de uma vez', async () => {
    await criarExemplos()
    const rotulos = todos(papel(await abrir()), 'View')
      .filter((no) => no.props.accessible)
      .map((no) => no.props.accessibilityLabel)
    expect(rotulos).toContain('O que funcionou. 18/12 · O roteiro ajudou.')
    expect(rotulos).toHaveLength(8)
  })

  it('avisa quantos itens ficaram de fora e mostra todos no texto completo', async () => {
    await encher()
    const tela = await abrir()
    const naFolha = linhas(tela).filter((no) => /Fato \d+\./.test(textoDe(no))).length
    const fora = 60 - naFolha
    expect(fora).toBeGreaterThan(20)
    expect(textoDe(tela)).toMatch(
      new RegExp(`${fora} itens ficaram fora desta página.*O texto completo traz tudo`),
    )

    await tocarEm(tela, 'Ver o texto completo')
    const texto = textoDe(todos(tela, 'Modal')[0]!)
    for (let i = 0; i < 60; i++) expect(texto).toContain(`Fato ${i}. ${NOTA.trim()}`)
  })
})

describe('compartilhar em PDF', () => {
  /** O texto que o PDF desenha, na ordem. */
  const doPdf = () => {
    const html = htmlDaFolha(compartilharPdf.mock.lastCall![0])
    return [...html.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map(([, texto]) => texto)
  }
  const daPrevia = (tela: TestInstance) => linhas(tela).map(textoDe)

  it('avisa que não tem senha e leva as linhas da prévia, com as mudanças e sem o escondido', async () => {
    await criarExemplos()
    const tela = await abrir()
    expect(textoDe(tela)).toContain('Ele não tem senha')
    await tocarEm(tela, 'Ver os itens: Incidentes')
    await editar(tela, '10/12 · O sinal tocou.', '10/12 · O sinal assustou.')
    await tocarEm(tela, 'Ver os itens: O que funcionou')
    await tocarEm(tela, 'Esconder: 18/12 · O roteiro ajudou.')

    await tocarEm(tela, 'Compartilhar em PDF')
    expect(doPdf()).toEqual(daPrevia(tela))
    expect(doPdf()).toContain('10/12 · O sinal assustou.')
    expect(doPdf().join()).not.toContain('O roteiro ajudou.')
    // Quem recebe vê o nome do arquivo: ele não traz o apelido.
    expect(compartilharPdf.mock.lastCall![1]).toBe('resumo-da-reuniao-2026-12-21.pdf')
  })

  it('com registros demais, o PDF continua igual à prévia, com o aviso', async () => {
    for (let i = 0; i < 60; i++)
      await criar({ tipo: 'incidente', data: '2026-12-10', nota: `Fato ${i}. `.repeat(30) })
    const tela = await abrir()
    await tocarEm(tela, 'Compartilhar em PDF')
    expect(doPdf()).toEqual(daPrevia(tela))
    expect(doPdf().join()).toContain('ficaram fora desta página')
  })

  it('enquanto prepara, não aceita outro toque; se falhar, avisa e deixa tentar de novo', async () => {
    const tela = await abrir()
    let falhar!: (erro: Error) => void
    compartilharPdf.mockReturnValueOnce(new Promise((_, rejeitar) => (falhar = rejeitar)))
    await tocarEm(tela, 'Compartilhar em PDF')
    await tocarEm(tela, 'Preparando o PDF…')
    expect(compartilharPdf).toHaveBeenCalledTimes(1)

    await act(async () => falhar(new Error('sem espaço')))
    expect(textoDe(tela)).toContain('Não foi possível preparar ou compartilhar o PDF agora.')
    await tocarEm(tela, 'Compartilhar em PDF')
    expect(compartilharPdf).toHaveBeenCalledTimes(2)
    expect(textoDe(tela)).not.toContain('Não foi possível preparar')
  })
})

describe('copiar o texto completo', () => {
  it('copia todos os itens, também os que não couberam, e confirma', async () => {
    for (let i = 0; i < 60; i++)
      await criar({ tipo: 'incidente', data: '2026-12-10', nota: `Fato ${i}.` })
    const tela = await abrir()
    await tocarEm(tela, 'Ver o texto completo')
    expect(setStringAsync).not.toHaveBeenCalled()
    await tocarEm(tela, 'Copiar o texto')
    const [texto, opcoes] = setStringAsync.mock.lastCall!
    for (let i = 0; i < 60; i++) expect(texto).toContain(`• 10/12 · Fato ${i}.\n`)
    expect(texto).toMatch(
      /^Reunião escolar · .*\nLéo · 8º ano · 24\/11\/2026 a 21\/12\/2026\n\nO que funcionou\n/,
    )
    expect(opcoes).toEqual({ android: { isSensitive: true }, ios: { localOnly: true } })
    expect(temBotao(tela, 'Texto copiado')).toBe(true)
    expect(sistema.anuncios).toContain('Texto copiado')
  })

  it('se não der para copiar, avisa e não diz que copiou', async () => {
    setStringAsync.mockRejectedValue(new Error('negado'))
    const tela = await abrir()
    await tocarEm(tela, 'Ver o texto completo')
    await tocarEm(tela, 'Copiar o texto')
    expect(textoDe(tela)).toContain('Não foi possível copiar agora.')
    expect(temBotao(tela, 'Copiar o texto')).toBe(true)
  })
})

describe('os ajustes de um item', () => {
  const SINAL = '10/12 · O sinal tocou.'

  it('esconder e editar mudam a folha e o texto, e nada no diário', async () => {
    await criarExemplos()
    const antes = await diarioInteiro()
    const tela = await abrir()

    await tocarEm(tela, 'Ver os itens: Incidentes')
    await editar(tela, SINAL, '10/12 · O sinal assustou.')
    expect(folha(tela)).toContain('10/12 · O sinal assustou.')
    expect(folha(tela)).not.toContain('O sinal tocou.')

    await tocarEm(tela, 'Ver os itens: O que funcionou')
    await tocarEm(tela, 'Esconder: 18/12 · O roteiro ajudou.')
    expect(folha(tela)).not.toContain('O roteiro ajudou.')
    expect(folha(tela)).toContain('Nenhum exemplo incluído neste resumo.')
    expect(textoDe(tela)).toContain('1 item que você escondeu não entra na folha nem no texto.')

    await tocarEm(tela, 'Ver o texto completo')
    const texto = textoDe(todos(tela, 'Modal')[0]!)
    expect(texto).toContain('O sinal assustou.')
    expect(texto).not.toContain('O roteiro ajudou.')

    await esperar()
    expect(await diarioInteiro()).toEqual(antes)
    // Outra tela aberta depois começa do original.
    expect(folha(await abrir())).toContain('O sinal tocou.')
  })

  it('dá para voltar atrás nos dois', async () => {
    await criarExemplos()
    const tela = await abrir()
    await tocarEm(tela, 'Ver os itens: Incidentes')
    await editar(tela, SINAL, 'Outro texto')
    await tocarEm(tela, 'Voltar ao original: Outro texto')
    expect(folha(tela)).toContain(SINAL)
    await tocarEm(tela, `Esconder: ${SINAL}`)
    expect(folha(tela)).not.toContain('Incidentes')
    await tocarEm(tela, `Mostrar de novo: ${SINAL}`)
    expect(folha(tela)).toContain(SINAL)
  })

  it('a edição sai se o registro mudar no diário, e a tela pede para conferir', async () => {
    await criarExemplos()
    const tela = await abrir()
    await tocarEm(tela, 'Ver os itens: Incidentes')
    await editar(tela, SINAL, 'Outro texto')

    const [registro] = await repositorios.registros.listar(app.perfil.id, { tipo: 'incidente' })
    await repositorios.registros.editar(registro!.id, { nota: 'O alarme tocou.' })
    await act(async () => app.foco!())
    await esperar()
    expect(folha(tela)).toContain('10/12 · O alarme tocou.')
    expect(textoDe(tela)).toContain('Em 1 item, a sua mudança saiu')
    await tocarEm(tela, 'Já conferi: 10/12 · O alarme tocou.')
    expect(textoDe(tela)).not.toContain('a sua mudança saiu')
  })

  it('se o dia virar com a edição aberta, a contagem velha não vai para a folha', async () => {
    await criar({ tipo: 'dia_completo', data: '2026-11-24' })
    await criar({ tipo: 'dia_completo', data: '2026-12-16' })
    const tela = await abrir()
    await tocarEm(tela, 'Ver os itens: Dias na escola')
    await tocarEm(tela, 'Editar: 2 dias completos')
    await escrever(tela, 'Ficou dois dias inteiros')

    vi.setSystemTime(new Date(2026, 11, 22, 8))
    await act(async () => mudarEstadoDoApp('active'))
    await esperar()
    await tocarEm(tela, 'Usar no resumo')
    expect(folha(tela)).toContain('1 dia completo')
    expect(folha(tela)).not.toContain('Ficou dois dias inteiros')
    expect(textoDe(tela)).toContain('Em 1 item, a sua mudança saiu')
  })

  it('a contagem editada sai em outro período, mesmo com o mesmo número, e volta com ele', async () => {
    await criar({ tipo: 'dia_completo', data: '2026-12-10' })
    await criar({ tipo: 'dia_completo', data: '2026-12-16' })
    const tela = await abrir()
    await tocarEm(tela, 'Ver os itens: Dias na escola')
    await editar(tela, '2 dias completos', 'Só 2 dias completos em 4 semanas')
    expect(folha(tela)).toContain('Só 2 dias completos em 4 semanas')

    await escolherPeriodo(tela, 'Últimas 4 semanas', 'Últimas 12 semanas')
    expect(folha(tela)).toContain('2 dias completos')
    expect(folha(tela)).not.toContain('em 4 semanas')
    expect(textoDe(tela)).toContain('Em 1 item, a sua mudança saiu')

    await escolherPeriodo(tela, 'Últimas 12 semanas', 'Últimas 4 semanas')
    expect(folha(tela)).toContain('Só 2 dias completos em 4 semanas')
    expect(textoDe(tela)).not.toContain('a sua mudança saiu')
  })

  it('a edição continua quando o período passa a mostrar o ano', async () => {
    Platform.OS = 'android'
    await criarExemplos()
    const tela = await abrir()
    await tocarEm(tela, 'Ver os itens: Incidentes')
    await editar(tela, SINAL, 'Outro texto')
    await escolherPeriodo(tela, 'Últimas 4 semanas', 'Escolher as datas')
    await tocarEm(tela, 'De terça-feira, 24 de novembro')
    await act(async () => aberturas[0]!.onValueChange(null, instanteDe('2025-11-01')))
    expect(folha(tela)).toContain('03/11/2025 · Do ano passado.')
    expect(folha(tela)).toContain('Outro texto')
  })

  it('sem texto, diz o que falta; fechar com mudança pergunta antes', async () => {
    await criarExemplos()
    const tela = await abrir()
    await tocarEm(tela, 'Ver os itens: Incidentes')
    await editar(tela, SINAL, '  ')
    expect(textoDe(tela)).toContain('Escreva uma frase. Para tirar o item')
    expect(sistema.focos).toEqual(['Como este item aparece no resumo'])
    await tocarEm(tela, 'Fechar')
    expect(todos(tela, 'Modal')).toHaveLength(1)
    const sair = sistema.alertas[0]!.botoes.find(({ text }) => text === 'Sair sem guardar')
    await act(async () => sair!.onPress!())
    expect(todos(tela, 'Modal')).toEqual([])
    expect(folha(tela)).toContain(SINAL)
  })

  it('mostra dez itens por vez e marca os que ficaram fora da folha', async () => {
    for (let i = 0; i < 60; i++)
      await criar({ tipo: 'incidente', data: '2026-12-10', nota: `Fato ${i}.` })
    const tela = await abrir()
    const quantos = () => todos(tela, 'Pressable').filter((no) => textoDe(no) === 'Esconder').length
    await tocarEm(tela, 'Ver os itens: Incidentes')
    expect(quantos()).toBe(10)
    expect(textoDe(tela)).not.toContain('Só no texto completo')
    for (let i = 0; i < 5; i++) await tocarEm(tela, 'Ver mais itens: Incidentes')
    expect(quantos()).toBe(60)
    expect(temBotao(tela, 'Ver mais itens: Incidentes')).toBe(false)
    expect(textoDe(tela)).toContain('Só no texto completo')
    await tocarEm(tela, 'Recolher os itens: Incidentes')
    expect(quantos()).toBe(0)
  })
})
