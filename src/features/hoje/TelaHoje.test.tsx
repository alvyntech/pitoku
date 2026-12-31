import { act, useEffect } from 'react'
import { View } from 'react-native'
import type { TestInstance } from 'test-renderer'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { contraste } from '../../../tests/apoio/contraste'
import { aberturas } from '../../../tests/apoio/datetimepicker'
import { fundoDe } from '../../../tests/apoio/fundo'
import { larguraDe, medir } from '../../../tests/apoio/medir'
import { mudarEstadoDoApp, Platform, sistema } from '../../../tests/apoio/react-native'
import { margens } from '../../../tests/apoio/react-native-safe-area-context'
import { achar, estiloDe, renderizar, textoDe, tocar, todos } from '../../../tests/apoio/renderizar'
import type { Conexao } from '@/data/banco/conexao'
import { conexaoDeTeste } from '@/data/banco/conexao-de-teste'
import { migrar } from '@/data/banco/migrar'
import { criarRepositorios, type Repositorios } from '@/data/repositorios'
import type { NovoRegistro } from '@/domain/registro'
import { LocalidadeProvider } from '@/features/localidade/LocalidadeProvider'
import { ABAS } from '@/features/navegacao/abas'
import { BarraDeAbas } from '@/features/navegacao/BarraDeAbas'
import { TelaHoje } from './TelaHoje'

// A tela sobre um SQLite de verdade. A navegação e o calendário do sistema são de mentira.
const app = vi.hoisted(() => ({
  navigate: vi.fn(),
  setParams: vi.fn(),
  guardado: undefined as string | undefined,
  foco: undefined as undefined | (() => () => void),
  repositorios: undefined as unknown,
  perfil: { id: '', apelido: 'Léo' },
}))
vi.mock('expo-router', () => ({
  useRouter: () => app,
  useLocalSearchParams: () => ({ guardado: app.guardado }),
  useFocusEffect: (efeito: () => () => void) => {
    app.foco = efeito
    useEffect(efeito, [efeito])
  },
}))
vi.mock('@/features/banco/useRepositorios', () => ({ useRepositorios: () => app.repositorios }))
vi.mock('@/features/perfil/PortaDoPerfil', () => ({ usePerfil: () => app.perfil }))

let conexao: Conexao
let repositorios: Repositorios
const NOMES = [
  'Dia completo',
  'Dia encurtado',
  'Ficar em casa',
  'Incidente',
  'Conversa',
  'Funcionou',
]

beforeEach(async () => {
  vi.clearAllMocks()
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 25, 15) })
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
  app.perfil = { id, apelido: 'Léo' }
  app.repositorios = repositorios
  app.guardado = undefined
  aberturas.length = 0
  Object.assign(sistema, { modo: 'light', fontScale: 1, largura: 390, anuncios: [] })
  Object.assign(margens, { top: 47, right: 0, bottom: 34, left: 0 })
  Platform.OS = 'ios'
})
afterEach(() => vi.useRealTimers())

// O banco de teste responde em outra volta do laço de eventos.
const esperar = () => act(async () => new Promise<void>((seguir) => setTimeout(seguir, 20)))

async function abrir() {
  const tela = await renderizar(
    <LocalidadeProvider>
      <TelaHoje />
    </LocalidadeProvider>,
  )
  await esperar()
  return tela
}
const tocarEm = async (tela: TestInstance, nome: string) => {
  await tocar(tela, 'Pressable', nome)
  await esperar()
}
const criar = (...novos: NovoRegistro[]) =>
  novos.reduce(
    (antes, novo) =>
      antes.then(() => repositorios.registros.criar(app.perfil.id, novo)).then(() => undefined),
    Promise.resolve(),
  )
const guardados = async () =>
  (await repositorios.registros.listar(app.perfil.id)).map(({ tipo, data }) => [tipo, data])
const tem = (tela: TestInstance, texto: string) =>
  todos(tela, 'Text').some((no) => textoDe(no) === texto)
const cartao = (tela: TestInstance, titulo: string) =>
  textoDe(todos(tela, 'Text').find((no) => textoDe(no) === titulo)!.parent!)

describe('Dia completo', () => {
  it('é guardado com um toque e pode ser desfeito', async () => {
    const tela = await abrir()
    await tocarEm(tela, 'Dia completo')
    expect(await guardados()).toEqual([['dia_completo', '2026-12-25']])
    expect(app.navigate).not.toHaveBeenCalled()
    expect(tem(tela, 'Dia completo guardado.')).toBe(true)
    expect(cartao(tela, 'Últimos registros')).toContain('Dia completoHoje')

    await tocarEm(tela, 'Desfazer')
    expect(await guardados()).toEqual([])
    expect(tem(tela, 'Registro desfeito.')).toBe(true)
    expect(tem(tela, 'O diário está pronto')).toBe(true)
    expect(() => achar(tela, 'Pressable', 'Desfazer')).toThrow()
    expect(sistema.anuncios).toEqual(['Dia completo guardado.', 'Registro desfeito.'])

    await tocarEm(tela, 'Fechar aviso')
    expect(tem(tela, 'Registro desfeito.')).toBe(false)
  })

  it('dois toques seguidos guardam um registro só', async () => {
    const tela = await abrir()
    const botao = achar(tela, 'Pressable', 'Dia completo')
    await act(async () => {
      ;(botao.props.onPress as () => void)()
      ;(botao.props.onPress as () => void)()
    })
    await esperar()
    expect(await guardados()).toHaveLength(1)
  })

  it('não repete o dia que já está no diário nem oferece desfazer o que não fez', async () => {
    await criar({ tipo: 'dia_completo', data: '2026-12-25' })
    const tela = await abrir()
    await tocarEm(tela, 'Dia completo')
    expect(await guardados()).toHaveLength(1)
    expect(tem(tela, 'Este dia já está no diário como dia completo.')).toBe(true)
    expect(() => achar(tela, 'Pressable', 'Desfazer')).toThrow()
  })

  it('se não der para guardar, avisa e o toque seguinte tenta de novo', async () => {
    const tela = await abrir()
    const falha = vi
      .spyOn(repositorios.registros, 'criar')
      .mockRejectedValueOnce(new Error('cheio'))
    await tocarEm(tela, 'Dia completo')
    expect(tem(tela, 'Não foi possível guardar agora. Tente de novo.')).toBe(true)
    expect(tem(tela, 'Dia completo guardado.')).toBe(false)

    falha.mockRestore()
    await tocarEm(tela, 'Dia completo')
    expect(await guardados()).toHaveLength(1)
    expect(tem(tela, 'Não foi possível guardar agora. Tente de novo.')).toBe(false)
  })

  it('se não der para desfazer, avisa e mantém o Desfazer', async () => {
    const tela = await abrir()
    await tocarEm(tela, 'Dia completo')
    vi.spyOn(repositorios.registros, 'apagar').mockRejectedValueOnce(new Error('ocupado'))
    await tocarEm(tela, 'Desfazer')
    expect(textoDe(tela)).toContain('Não foi possível desfazer.')
    await tocarEm(tela, 'Desfazer')
    expect(await guardados()).toEqual([])
  })

  it.each(['fechar o aviso', 'sair da aba'])(
    'o erro ao desfazer não fica na tela depois de %s',
    async (caminho) => {
      const tela = await abrir()
      await tocarEm(tela, 'Dia completo')
      vi.spyOn(repositorios.registros, 'apagar').mockRejectedValueOnce(new Error('ocupado'))
      await tocarEm(tela, 'Desfazer')
      expect(textoDe(tela)).toContain('Não foi possível desfazer.')

      if (caminho === 'fechar o aviso') await tocarEm(tela, 'Fechar aviso')
      else {
        let sair: () => void
        await act(async () => void (sair = app.foco!()))
        await act(async () => sair())
        await esperar()
      }
      expect(textoDe(tela)).not.toContain('Não foi possível desfazer.')
      expect(() => achar(tela, 'Pressable', 'Desfazer')).toThrow()
    },
  )
})

it('os outros cinco tipos abrem o formulário com o tipo e a data, sem guardar nada', async () => {
  const tela = await abrir()
  const tipos = ['dia_encurtado', 'ficar_em_casa', 'incidente', 'conversa', 'funcionou']
  for (const [i, tipo] of tipos.entries()) {
    await tocarEm(tela, NOMES[i + 1]!)
    expect(app.navigate).toHaveBeenLastCalledWith({
      pathname: '/novo-registro',
      params: { tipo, data: '2026-12-25' },
    })
  }
  expect(await guardados()).toEqual([])
})

describe('ao voltar do formulário', () => {
  it.each([
    ['2026-12-25', 'Registro guardado.'],
    ['2026-12-23', 'Registro de 23 de dez guardado.'],
  ])('confirma o registro de %s e oferece Desfazer', async (data, mensagem) => {
    const { id } = await repositorios.registros.criar(app.perfil.id, { tipo: 'incidente', data })
    app.guardado = id
    const tela = await abrir()
    expect(tem(tela, mensagem)).toBe(true)
    expect(app.setParams).toHaveBeenCalledExactlyOnceWith({ guardado: undefined })

    await tocarEm(tela, 'Desfazer')
    expect(await guardados()).toEqual([])
    expect(tem(tela, 'Registro desfeito.')).toBe(true)
  })

  const NOTA = 'Contou o que combinamos na entrada. '.repeat(40).trim()
  async function desfazerNotaLonga() {
    const registro = await repositorios.registros.criar(app.perfil.id, {
      tipo: 'incidente',
      data: '2026-12-25',
      nota: NOTA,
    })
    app.guardado = registro.id
    const tela = await abrir()
    await tocarEm(tela, 'Desfazer')
    expect(await repositorios.registros.porId(registro.id)).toBeNull()
    return { tela, registro }
  }

  it('desfazer não perde o texto: dá para trazer o registro de volta igual', async () => {
    const { tela, registro } = await desfazerNotaLonga()
    await tocarEm(tela, 'Trazer de volta')
    expect(await repositorios.registros.porId(registro.id)).toEqual(registro)
    expect(tem(tela, 'O registro voltou ao diário.')).toBe(true)
    expect(cartao(tela, 'Últimos registros')).toContain('Incidente')
    expect(() => achar(tela, 'Pressable', 'Trazer de volta')).toThrow()
  })

  it('se não der para trazer de volta, avisa e deixa tentar de novo', async () => {
    const { tela, registro } = await desfazerNotaLonga()
    vi.spyOn(repositorios.registros, 'devolver').mockRejectedValueOnce(new Error('cheio'))
    await tocarEm(tela, 'Trazer de volta')
    expect(textoDe(tela)).toContain('Não foi possível trazer o registro de volta.')
    await tocarEm(tela, 'Trazer de volta')
    expect(await repositorios.registros.porId(registro.id)).toEqual(registro)
    expect(textoDe(tela)).not.toContain('Não foi possível')
  })

  it('fechar o aviso encerra o prazo, e o registro não volta', async () => {
    const { tela } = await desfazerNotaLonga()
    await tocarEm(tela, 'Fechar aviso')
    expect(() => achar(tela, 'Pressable', 'Trazer de volta')).toThrow()
    expect(await guardados()).toEqual([])
  })

  it('tocar em Dia completo num dia já guardado avisa e não tira o Trazer de volta', async () => {
    await criar({ tipo: 'dia_completo', data: '2026-12-25' })
    const { tela, registro } = await desfazerNotaLonga()
    await tocarEm(tela, 'Dia completo')
    expect(tem(tela, 'Este dia já está no diário como dia completo.')).toBe(true)
    expect(await guardados()).toHaveLength(1)

    await tocarEm(tela, 'Trazer de volta')
    expect(await repositorios.registros.porId(registro.id)).toEqual(registro)
    expect(tem(tela, 'Este dia já está no diário como dia completo.')).toBe(false)
  })

  it('guardar outro registro encerra o prazo: o Desfazer passa a ser do novo', async () => {
    const { tela, registro } = await desfazerNotaLonga()
    await tocarEm(tela, 'Dia completo')
    expect(tem(tela, 'Dia completo guardado.')).toBe(true)
    achar(tela, 'Pressable', 'Desfazer')
    expect(() => achar(tela, 'Pressable', 'Trazer de volta')).toThrow()
    expect(await repositorios.registros.porId(registro.id)).toBeNull()
  })

  it('um endereço com um id que não existe não confirma nada', async () => {
    app.guardado = 'nenhum'
    const tela = await abrir()
    expect(() => achar(tela, 'Pressable', 'Fechar aviso')).toThrow()
  })
})

describe('outra data', () => {
  it('no Android, o diálogo muda o dia do registro e vai até hoje', async () => {
    Platform.OS = 'android'
    const tela = await abrir()
    await tocarEm(tela, 'Sexta-feira, 25 de dezembro')
    expect(aberturas[0]!.maximumDate.toDateString()).toBe(new Date(2026, 11, 25).toDateString())
    await act(async () => aberturas[0]!.onValueChange(null, new Date(2026, 11, 23, 0, 30)))
    achar(tela, 'Pressable', 'Quarta-feira, 23 de dezembro')

    await tocarEm(tela, 'Dia completo')
    expect(await guardados()).toEqual([['dia_completo', '2026-12-23']])
    expect(tem(tela, 'Dia completo de 23 de dez guardado.')).toBe(true)
    await tocarEm(tela, 'Conversa')
    expect(app.navigate.mock.lastCall?.[0]).toMatchObject({ params: { data: '2026-12-23' } })

    await tocarEm(tela, 'Voltar para hoje')
    achar(tela, 'Pressable', 'Sexta-feira, 25 de dezembro')
    expect(() => achar(tela, 'Pressable', 'Voltar para hoje')).toThrow()
  })

  it('no iPhone, a data só muda ao confirmar', async () => {
    const tela = await abrir()
    const girarPara = (dia: number) =>
      act(async () =>
        (todos(tela, 'DateTimePicker')[0]!.props.onValueChange as (e: null, d: Date) => void)(
          null,
          new Date(2026, 11, dia, 12),
        ),
      )
    await tocarEm(tela, 'Sexta-feira, 25 de dezembro')
    await girarPara(20)
    await tocarEm(tela, 'Fechar')
    achar(tela, 'Pressable', 'Sexta-feira, 25 de dezembro')

    await tocarEm(tela, 'Sexta-feira, 25 de dezembro')
    await girarPara(23)
    await tocarEm(tela, 'Usar esta data')
    achar(tela, 'Pressable', 'Quarta-feira, 23 de dezembro')
    expect(todos(tela, 'Modal')).toEqual([])
  })

  it('ao voltar ao app no dia seguinte, a data é a do novo dia', async () => {
    Platform.OS = 'android'
    const tela = await abrir()
    await tocarEm(tela, 'Sexta-feira, 25 de dezembro')
    await act(async () => aberturas[0]!.onValueChange(null, new Date(2026, 11, 23)))

    await act(async () => mudarEstadoDoApp('active'))
    achar(tela, 'Pressable', 'Quarta-feira, 23 de dezembro')

    vi.setSystemTime(new Date(2026, 11, 26, 8))
    await act(async () => mudarEstadoDoApp('active'))
    await esperar()
    achar(tela, 'Pressable', 'Sábado, 26 de dezembro')
  })

  it('com a tela aberta na virada da meia-noite, a data passa para o novo dia', async () => {
    // Só a data é de mentira: o temporizador da tela corre no relógio de verdade.
    vi.setSystemTime(new Date(2026, 11, 25, 23, 59, 59, 800))
    const tela = await abrir()
    achar(tela, 'Pressable', 'Sexta-feira, 25 de dezembro')

    vi.setSystemTime(new Date(2026, 11, 26))
    await act(async () => new Promise<void>((seguir) => setTimeout(seguir, 300)))
    achar(tela, 'Pressable', 'Sábado, 26 de dezembro')
    await tocarEm(tela, 'Dia completo')
    expect(await guardados()).toEqual([['dia_completo', '2026-12-26']])
  })
})

describe('os registros na tela', () => {
  it('lista o que espera resposta e os três últimos', async () => {
    await criar(
      { tipo: 'conversa', data: '2026-11-02', nota: 'Pedi a ata.', aguardandoResposta: true },
      { tipo: 'conversa', data: '2026-12-01', nota: 'Combinado.', respondidaEm: '2026-12-02' },
      { tipo: 'incidente', data: '2026-12-10', nota: 'O sinal tocou na leitura.' },
      { tipo: 'dia_completo', data: '2026-12-23' },
      { tipo: 'funcionou', data: '2026-12-24', nota: 'O roteiro visual ajudou.' },
    )
    const tela = await abrir()

    const aguardando = cartao(tela, 'Aguardando resposta')
    expect(aguardando).toContain('Conversa com a escola2 de novPedi a ata.')
    expect(aguardando).not.toContain('Combinado.')
    const ultimos = cartao(tela, 'Últimos registros')
    expect(ultimos).toContain('Algo que funcionouOntemO roteiro visual ajudou.')
    expect(ultimos).toContain('23 de dez')
    expect(ultimos).toContain('10 de dez')
    expect(ultimos).not.toContain('Combinado.')
    expect(tem(tela, 'O diário está pronto')).toBe(false)

    await tocarEm(tela, 'Ver diário')
    expect(app.navigate).toHaveBeenCalledWith('/diario')
  })

  it('tocar em um registro abre o detalhe dele', async () => {
    const { id } = await repositorios.registros.criar(app.perfil.id, {
      tipo: 'incidente',
      data: '2026-12-24',
    })
    const tela = await abrir()
    await tocarEm(tela, 'IncidenteOntem')
    expect(app.navigate).toHaveBeenCalledExactlyOnceWith({
      pathname: '/registro/[id]',
      params: { id },
    })
  })

  it('no primeiro dia, explica como começar', async () => {
    const tela = await abrir()
    expect(cartao(tela, 'O diário está pronto')).toContain('Só a data é obrigatória')
    expect(tem(tela, 'Últimos registros')).toBe(false)
    expect(tem(tela, 'Aguardando resposta')).toBe(false)
  })

  it('ao voltar de outra tela, mostra o que mudou e fecha o aviso', async () => {
    const tela = await abrir()
    await tocarEm(tela, 'Dia completo')
    await criar({ tipo: 'incidente', data: '2026-12-25' })
    let sair: () => void
    await act(async () => void (sair = app.foco!()))
    await act(async () => sair())
    await esperar()
    expect(cartao(tela, 'Últimos registros')).toContain('Incidente')
    expect(tem(tela, 'Dia completo guardado.')).toBe(false)
  })

  it('se não der para ler, avisa em vez de parecer vazio, e deixa tentar de novo', async () => {
    await criar({ tipo: 'incidente', data: '2026-12-25' })
    vi.spyOn(repositorios.registros, 'listar').mockRejectedValueOnce(new Error('ilegível'))
    const tela = await abrir()
    expect(textoDe(tela)).toContain('Não foi possível abrir os registros agora.')
    expect(tem(tela, 'O diário está pronto')).toBe(false)
    await tocarEm(tela, 'Tentar de novo')
    expect(tem(tela, 'Últimos registros')).toBe(true)
    expect(textoDe(tela)).not.toContain('Não foi possível abrir')
  })
})

// O último registro é de meses atrás: é aqui que uma cobrança apareceria.
it('não mostra sequência de dias nem cobra os dias sem registro', async () => {
  await criar(
    { tipo: 'dia_completo', data: '2026-08-03' },
    { tipo: 'dia_completo', data: '2026-08-04' },
    { tipo: 'conversa', data: '2026-08-05', aguardandoResposta: true },
  )
  const texto = textoDe(await abrir())
  expect(texto).not.toMatch(
    /sequência|seguidos|\d+ dias?\b|sem registr|atrasad|não registr|faz tempo/i,
  )
})

describe('layout calculado com o Yoga', () => {
  /** A tela inteira, com a barra de abas, e a parte dela que rola. */
  async function abrirComBarra(largura: number, altura: number, fontScale = 1) {
    Object.assign(sistema, { largura, fontScale })
    const routes = ABAS.map(({ rota }) => ({ key: rota, name: rota }))
    const raiz = await renderizar(
      <LocalidadeProvider>
        <View style={{ flex: 1 }}>
          <TelaHoje />
          <BarraDeAbas state={{ index: 0, routes }} emitter={{} as never} navigateToTab={vi.fn()} />
        </View>
      </LocalidadeProvider>,
    )
    await esperar()
    const calcular = () => {
      const caixa = medir(todos(raiz, 'View')[0]!, { largura, altura, fontScale })
      const rolagem = caixa(todos(raiz, 'ScrollView')[0]!)
      const botoes = NOMES.map((nome) => caixa(achar(raiz, 'Pressable', nome)))
      return { rolagem, botoes, fim: Math.max(...botoes.map(({ base }) => base)), caixa }
    }
    return { raiz, calcular }
  }

  it.each([
    ['iPhone, 47 em cima e 34 embaixo', { top: 47, bottom: 34 }],
    ['Android com três botões, 24 em cima e 48 embaixo', { top: 24, bottom: 48 }],
  ])('em 390 × 844, os seis tipos aparecem sem rolar: %s', async (_nome, bordas) => {
    Object.assign(margens, bordas)
    // O apelido mais longo que o campo aceita, para a pergunta ocupar mais linhas.
    app.perfil.apelido = 'Maria Clara Wandaw'
    const { raiz, calcular } = await abrirComBarra(390, 844)
    const { rolagem, botoes, fim } = calcular()
    expect(fim).toBeLessThanOrEqual(rolagem.base)
    // Três por linha, sem sobrepor nem passar da borda.
    expect(new Set(botoes.map(({ topo }) => topo)).size).toBe(2)
    for (const { esquerda, direita, topo, base } of botoes) {
      expect(esquerda).toBeGreaterThanOrEqual(0)
      expect(direita).toBeLessThanOrEqual(390)
      expect(Math.min(direita - esquerda, base - topo)).toBeGreaterThanOrEqual(48)
    }

    // O aviso encolhe a área que rola, e mesmo assim os seis continuam à vista.
    await tocarEm(raiz, 'Dia completo')
    const comAviso = calcular()
    expect(comAviso.rolagem.base).toBeLessThan(rolagem.base)
    expect(comAviso.fim).toBeLessThanOrEqual(comAviso.rolagem.base)
  })

  it.each([
    ['iPhone, 47 em cima', { top: 47, bottom: 34 }],
    ['iPhone, 59 em cima', { top: 59, bottom: 34 }],
    ['Android com três botões', { top: 24, bottom: 48 }],
  ])('com outra data e o aviso, os seis tipos ainda cabem: %s', async (_nome, bordas) => {
    Object.assign(margens, bordas)
    app.perfil.apelido = 'Maria Clara Wandaw'
    Platform.OS = 'android'
    const { raiz, calcular } = await abrirComBarra(390, 844)
    await tocarEm(raiz, 'Sexta-feira, 25 de dezembro')
    await act(async () => aberturas[0]!.onValueChange(null, new Date(2025, 11, 24)))
    // Com o ano, a mensagem é a mais longa possível.
    await tocarEm(raiz, 'Dia completo')
    expect(tem(raiz, 'Dia completo de 24 de dez de 2025 guardado.')).toBe(true)
    achar(raiz, 'Pressable', 'Voltar para hoje')
    const { rolagem, fim } = calcular()
    expect(fim).toBeLessThanOrEqual(rolagem.base)

    await tocarEm(raiz, 'Desfazer')
    achar(raiz, 'Pressable', 'Trazer de volta')
    const desfeito = calcular()
    expect(desfeito.fim).toBeLessThanOrEqual(desfeito.rolagem.base)
  })

  it('a conta acusa quando não cabe', async () => {
    const { calcular } = await abrirComBarra(390, 480)
    const { rolagem, fim } = calcular()
    expect(fim).toBeGreaterThan(rolagem.base)
  })

  it.each([
    [320, 1],
    [390, 1.3],
    [390, 2],
    [390, 3.1],
    [844, 1],
  ])('em %i de largura e letra %f, nenhuma palavra passa do botão', async (largura, fontScale) => {
    const { raiz, calcular } = await abrirComBarra(largura, 844, fontScale)
    const { caixa } = calcular()
    for (const nome of NOMES) {
      const botao = achar(raiz, 'Pressable', nome)
      const texto = todos(botao, 'Text')[0]!
      const maiorPalavra = Math.max(
        ...nome.split(' ').map((palavra) => larguraDe(palavra, texto, fontScale)),
      )
      const { esquerda, direita } = caixa(botao)
      expect(maiorPalavra + 10, nome).toBeLessThanOrEqual(direita - esquerda)
    }
  })
})

describe.each(['light', 'dark'] as const)('modo %s', (modo) => {
  it.each([false, true])('contraste AA, com os botões pressionados: %s', async (pressed) => {
    sistema.modo = modo
    await criar({
      tipo: 'conversa',
      data: '2026-12-24',
      nota: 'Exemplo.',
      aguardandoResposta: true,
    })
    const tela = await abrir()
    await tocarEm(tela, 'Dia completo')
    for (const texto of todos(tela, 'Text')) {
      const cor = estiloDe(texto).color as string
      expect(contraste(cor, fundoDe(texto, pressed)), textoDe(texto)).toBeGreaterThanOrEqual(4.5)
    }
  })
})
