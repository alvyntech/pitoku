import { act, useEffect } from 'react'
import type { TestInstance } from 'test-renderer'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { mudarEstadoDoApp, Platform, sistema } from '../../../tests/apoio/react-native'
import { medir } from '../../../tests/apoio/medir'
import { achar, renderizar, textoDe, tocar, todos } from '../../../tests/apoio/renderizar'
import type { Conexao } from '@/data/banco/conexao'
import { conexaoDeTeste } from '@/data/banco/conexao-de-teste'
import { migrar } from '@/data/banco/migrar'
import { criarRepositorios, type Repositorios } from '@/data/repositorios'
import { LocalidadeProvider } from '@/features/localidade/LocalidadeProvider'
import { TelaSemana } from './TelaSemana'

// A tela sobre um SQLite de verdade. Só a navegação é de mentira.
const app = vi.hoisted(() => ({
  repositorios: undefined as unknown,
  perfil: { id: '', apelido: 'Léo' },
}))
vi.mock('expo-router', () => ({
  useRouter: () => ({}),
  useFocusEffect: (efeito: () => () => void) => useEffect(efeito, [efeito]),
}))
vi.mock('@/features/banco/useRepositorios', () => ({ useRepositorios: () => app.repositorios }))
vi.mock('@/features/perfil/PortaDoPerfil', () => ({ usePerfil: () => app.perfil }))

const NAO_GUARDOU = 'Não foi possível guardar agora. Tente de novo.'
const ESTA = '28 de dezembro de 2026 a 3 de janeiro de 2027'
let conexao: Conexao
let repositorios: Repositorios
let tempo: string
let pausa: string

beforeEach(async () => {
  // Uma sexta-feira, em uma semana que começou no ano anterior.
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2027, 0, 1, 15) })
  conexao = conexaoDeTeste()
  await migrar(conexao)
  let ultimoId = 0
  repositorios = criarRepositorios(conexao, {
    novoId: () => `id-${++ultimoId}`,
    agora: () => new Date(),
  })
  const perfil = { apelido: 'Léo', anoEscolar: 8, localidade: 'br' }
  const { id } = await repositorios.perfis.criar(perfil)
  app.perfil = { id, apelido: 'Léo' }
  app.repositorios = repositorios
  tempo = (await repositorios.apoios.criar(id, { texto: 'Tempo extra' })).id
  pausa = (await repositorios.apoios.criar(id, { texto: 'Pausa' })).id
  Object.assign(sistema, { anuncios: [] })
  Platform.OS = 'ios'
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
})

// O banco de teste responde em outra volta do laço de eventos.
const esperar = (ms = 20) => act(async () => new Promise<void>((seguir) => setTimeout(seguir, ms)))

async function abrir() {
  const tela = await renderizar(
    <LocalidadeProvider>
      <TelaSemana />
    </LocalidadeProvider>,
  )
  await esperar()
  return tela
}
const botao = async (tela: TestInstance, nome: string) => {
  await tocar(tela, 'Pressable', nome)
  await esperar()
}
const grupo = (tela: TestInstance, apoio: string) =>
  todos(tela, 'View').find(
    (no) => no.props.accessibilityRole === 'radiogroup' && no.props.accessibilityLabel === apoio,
  )!
const responder = async (tela: TestInstance, apoio: string, resposta: string) => {
  await tocar(grupo(tela, apoio), 'Pressable', resposta)
  await esperar()
}
const marcadas = (tela: TestInstance, apoio: string) =>
  todos(grupo(tela, apoio), 'Pressable')
    .filter((no) => (no.props.accessibilityState as { checked: boolean }).checked)
    .map(textoDe)
const guardadas = () =>
  conexao.getAllAsync(
    'SELECT apoio_id AS id, semana, resposta FROM revisao_semanal ORDER BY semana, apoio_id',
    [],
  )
const tem = (tela: TestInstance, texto: string) =>
  todos(tela, 'Text').some((no) => textoDe(no) === texto)
/** O cartão de uma semana do histórico. */
const cartao = (tela: TestInstance, periodo: string) =>
  textoDe(achar(tela, 'Pressable', `Rever ou corrigir: ${periodo}`).parent!)

it('lista os apoios ativos e guarda cada resposta com um toque, na segunda-feira', async () => {
  const antigo = await repositorios.apoios.criar(app.perfil.id, { texto: 'Lugar na frente' })
  await repositorios.apoios.arquivar(antigo.id)
  const tela = await abrir()
  expect(tem(tela, ESTA)).toBe(true)
  expect(tem(tela, 'Esta semana')).toBe(true)
  expect(textoDe(tela)).not.toContain('Lugar na frente')
  expect(todos(grupo(tela, 'Pausa'), 'Pressable').map(textoDe)).toEqual([
    'Sim',
    'Em parte',
    'Não',
    'Não sei',
  ])
  expect(marcadas(tela, 'Pausa')).toEqual([])

  await responder(tela, 'Tempo extra', 'Em parte')
  await responder(tela, 'Pausa', 'Não sei')
  expect(await guardadas()).toEqual([
    { id: tempo, semana: '2026-12-28', resposta: 'parte' },
    { id: pausa, semana: '2026-12-28', resposta: 'nao_sei' },
  ])
  expect(marcadas(tela, 'Tempo extra')).toEqual(['Em parte'])
  expect(marcadas(await abrir(), 'Pausa')).toEqual(['Não sei'])
})

it('outro toque troca a resposta, e dá para tirar', async () => {
  const tela = await abrir()
  await responder(tela, 'Pausa', 'Sim')
  await responder(tela, 'Pausa', 'Não')
  expect(marcadas(tela, 'Pausa')).toEqual(['Não'])
  expect(await guardadas()).toMatchObject([{ resposta: 'nao' }])

  await botao(tela, 'Tirar resposta: Pausa')
  expect(marcadas(tela, 'Pausa')).toEqual([])
  expect(await guardadas()).toEqual([])
})

it('toques seguidos, sem esperar, são todos guardados', async () => {
  const tela = await abrir()
  const toque = (apoio: string, resposta: string) =>
    (achar(grupo(tela, apoio), 'Pressable', resposta).props.onPress as () => void)()
  await act(async () => {
    toque('Tempo extra', 'Sim')
    toque('Pausa', 'Não')
    toque('Pausa', 'Em parte')
  })
  // São três escritas seguidas: com a máquina ocupada, uma espera fixa pode não bastar.
  await vi.waitFor(
    async () => {
      await esperar(0)
      expect(await guardadas()).toMatchObject([
        { id: tempo, resposta: 'sim' },
        { id: pausa, resposta: 'parte' },
      ])
      expect(marcadas(tela, 'Pausa')).toEqual(['Em parte'])
    },
    { timeout: 4000 },
  )
})

it.each([1, 2])(
  'com letra %s×, responder não tira o próximo apoio de baixo do dedo',
  async (fontScale) => {
    const tela = await abrir()
    const topo = () => {
      const caixa = medir(tela, { largura: 390, altura: 844, fontScale })
      return caixa(grupo(tela, 'Pausa')).topo
    }
    const antes = topo()
    await responder(tela, 'Tempo extra', 'Sim')
    // Com letra grande, a opção marcada encolhe 2 pontos: a letra dela é a de rótulo.
    expect(Math.abs(topo() - antes)).toBeLessThanOrEqual(2)
  },
)

it('volta e corrige outra semana, e não passa da atual', async () => {
  await repositorios.revisoes.responder(pausa, '2026-12-23', 'sim')
  const tela = await abrir()
  expect(achar(tela, 'Pressable', 'Semana seguinte').props.disabled).toBe(true)

  await botao(tela, 'Semana anterior')
  expect(tem(tela, '21 a 27 de dezembro de 2026')).toBe(true)
  expect(tem(tela, 'Esta semana')).toBe(false)
  expect(marcadas(tela, 'Pausa')).toEqual(['Sim'])
  await responder(tela, 'Pausa', 'Em parte')
  expect(await guardadas()).toEqual([{ id: pausa, semana: '2026-12-21', resposta: 'parte' }])
  expect(cartao(tela, '21 a 27 de dezembro de 2026')).toContain('Pausa: Em parte')

  await botao(tela, 'Semana seguinte')
  expect(marcadas(tela, 'Pausa')).toEqual([])
  expect(tem(tela, 'Esta semana')).toBe(true)
  // O VoiceOver ouve cada troca, e nada ao abrir a tela.
  expect(sistema.anuncios).toEqual(['21 a 27 de dezembro de 2026', ESTA])

  await botao(tela, 'Semana anterior')
  await botao(tela, 'Semana anterior')
  await botao(tela, 'Voltar para esta semana')
  expect(tem(tela, 'Esta semana')).toBe(true)
})

it('abrir uma semana pelo histórico também avisa no VoiceOver', async () => {
  await repositorios.revisoes.responder(tempo, '2026-12-07', 'sim')
  const tela = await abrir()
  await botao(tela, 'Rever ou corrigir: 7 a 13 de dezembro de 2026')
  expect(marcadas(tela, 'Tempo extra')).toEqual(['Sim'])
  expect(sistema.anuncios).toEqual(['7 a 13 de dezembro de 2026'])
  await botao(tela, 'Rever ou corrigir: 14 a 20 de dezembro de 2026')
  await botao(tela, 'Voltar para esta semana')
  expect(sistema.anuncios.slice(1)).toEqual(['14 a 20 de dezembro de 2026', ESTA])
})

it('o histórico conta em palavras, e uma semana vazia aparece como não respondida', async () => {
  await repositorios.revisoes.responder(tempo, '2026-12-07', 'sim')
  await repositorios.revisoes.responder(pausa, '2026-12-23', 'nao_sei')
  const tela = await abrir()
  const semanas = todos(tela, 'Pressable').flatMap(
    (no) => /^Rever ou corrigir: (.+)/.exec(String(no.props.accessibilityLabel))?.[1] ?? [],
  )
  expect(semanas).toEqual([
    '21 a 27 de dezembro de 2026',
    '14 a 20 de dezembro de 2026',
    '7 a 13 de dezembro de 2026',
  ])
  expect(cartao(tela, semanas[0]!)).toBe(`${semanas[0]}Pausa: Não seiRever ou corrigir`)
  expect(cartao(tela, semanas[1]!)).toBe(`${semanas[1]}Não respondidaRever ou corrigir`)

  await botao(tela, `Rever ou corrigir: ${semanas[1]}`)
  await responder(tela, 'Pausa', 'Sim')
  expect(cartao(tela, semanas[1]!)).toContain('Pausa: Sim')
})

it('mostra oito semanas por vez', async () => {
  await repositorios.revisoes.responder(tempo, '2026-10-05', 'sim')
  const tela = await abrir()
  const quantas = () =>
    todos(tela, 'Pressable').filter((no) => textoDe(no) === 'Rever ou corrigir').length
  expect(quantas()).toBe(8)
  await botao(tela, 'Ver semanas mais antigas')
  expect(quantas()).toBe(12)
  expect(() => achar(tela, 'Pressable', 'Ver semanas mais antigas')).toThrow()
})

// Meses sem responder: é aqui que uma cobrança ou uma nota apareceria.
it('não cobra, não soma e não dá nota', async () => {
  await repositorios.revisoes.responder(tempo, '2026-10-05', 'sim')
  await repositorios.revisoes.responder(pausa, '2026-10-05', 'nao')
  const texto = textoDe(await abrir())
  expect(texto).not.toMatch(
    /%|por cento|\d+ de \d+|\d+\/\d+|nota\b|pontu|média|faltam?\b|pendente|atrasad|esquec|cumpri|lembrete/i,
  )
})

it('um apoio arquivado continua na semana respondida e só pode ser corrigido', async () => {
  await repositorios.revisoes.responder(pausa, '2026-12-23', 'sim')
  await repositorios.apoios.arquivar(pausa)
  const tela = await abrir()
  expect(grupo(tela, 'Pausa')).toBeUndefined()

  await botao(tela, 'Semana anterior')
  expect(tem(tela, 'Apoio arquivado')).toBe(true)
  expect(() => achar(tela, 'Pressable', 'Tirar resposta: Pausa')).toThrow()
  await responder(tela, 'Pausa', 'Em parte')
  expect(await guardadas()).toMatchObject([{ resposta: 'parte' }])
})

it('sem apoios, explica de onde eles vêm', async () => {
  await repositorios.apoios.arquivar(tempo)
  await repositorios.apoios.arquivar(pausa)
  const tela = await abrir()
  expect(textoDe(tela)).toContain('Nenhum apoio no plano agora.')
  expect(tem(tela, 'Semanas anteriores')).toBe(false)
})

it('se não der para guardar, avisa no apoio, não marca, e outro toque tenta de novo', async () => {
  const tela = await abrir()
  vi.spyOn(repositorios.revisoes, 'responder').mockRejectedValueOnce(new Error('cheio'))
  await responder(tela, 'Pausa', 'Sim')
  expect(marcadas(tela, 'Pausa')).toEqual([])
  expect(textoDe(grupo(tela, 'Pausa').parent!)).toContain(NAO_GUARDOU)

  // Responder outro apoio não esconde a falha deste.
  await responder(tela, 'Tempo extra', 'Sim')
  expect(tem(tela, NAO_GUARDOU)).toBe(true)
  await responder(tela, 'Pausa', 'Sim')
  expect(tem(tela, NAO_GUARDOU)).toBe(false)
  expect(marcadas(tela, 'Pausa')).toEqual(['Sim'])
})

it('em toques seguidos, o aviso some se só o primeiro não foi guardado', async () => {
  const tela = await abrir()
  vi.spyOn(repositorios.revisoes, 'responder').mockRejectedValueOnce(new Error('cheio'))
  await act(async () => {
    for (const resposta of ['Sim', 'Não']) {
      const { onPress } = achar(grupo(tela, 'Pausa'), 'Pressable', resposta).props
      ;(onPress as () => void)()
    }
  })
  await esperar()
  expect(marcadas(tela, 'Pausa')).toEqual(['Não'])
  expect(await guardadas()).toMatchObject([{ resposta: 'nao' }])
  expect(tem(tela, NAO_GUARDOU)).toBe(false)
})

it('se não der para ler, avisa em vez de parecer vazio, e deixa tentar de novo', async () => {
  vi.spyOn(repositorios.revisoes, 'listar').mockRejectedValueOnce(new Error('ilegível'))
  const tela = await abrir()
  expect(textoDe(tela)).toContain('Não foi possível mostrar as semanas agora.')
  expect(textoDe(tela)).not.toContain('Nenhum apoio no plano')
  await botao(tela, 'Tentar de novo')
  expect(textoDe(tela)).not.toContain('Não foi possível mostrar')
  expect(grupo(tela, 'Pausa')).toBeDefined()
})

it('na virada de domingo para segunda com a tela aberta, passa para a nova semana', async () => {
  // Só a data é de mentira: o temporizador da tela corre no relógio de verdade.
  vi.setSystemTime(new Date(2027, 0, 3, 23, 59, 59, 800))
  const tela = await abrir()
  await responder(tela, 'Pausa', 'Sim')
  vi.setSystemTime(new Date(2027, 0, 4))
  await esperar(300)
  expect(tem(tela, '4 a 10 de janeiro')).toBe(true)
  expect(marcadas(tela, 'Pausa')).toEqual([])
  expect(cartao(tela, ESTA)).toContain('Pausa: Sim')
  await responder(tela, 'Pausa', 'Não')
  expect(await guardadas()).toMatchObject([{ semana: '2026-12-28' }, { semana: '2027-01-04' }])
})

it('ao voltar ao app em outra semana, mantém a semana antiga que a pessoa estava vendo', async () => {
  const tela = await abrir()
  await botao(tela, 'Semana anterior')
  vi.setSystemTime(new Date(2027, 0, 5, 8))
  await act(async () => mudarEstadoDoApp('active'))
  await esperar()
  expect(tem(tela, '21 a 27 de dezembro de 2026')).toBe(true)
  await botao(tela, 'Voltar para esta semana')
  expect(tem(tela, '4 a 10 de janeiro')).toBe(true)
})
