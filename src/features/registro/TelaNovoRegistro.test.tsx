import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { act, useEffect, useState } from 'react'
import type { TestInstance } from 'test-renderer'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { contraste } from '../../../tests/apoio/contraste'
import { aberturas } from '../../../tests/apoio/datetimepicker'
import { fundoDe } from '../../../tests/apoio/fundo'
import { Platform, sistema } from '../../../tests/apoio/react-native'
import { achar, estiloDe, renderizar, textoDe, tocar, todos } from '../../../tests/apoio/renderizar'
import type { Conexao } from '@/data/banco/conexao'
import { conexaoDeTeste } from '@/data/banco/conexao-de-teste'
import { migrar } from '@/data/banco/migrar'
import { criarRepositorios, type Repositorios } from '@/data/repositorios'
import { TIPOS_DE_REGISTRO, type Registro, type TipoDeRegistro } from '@/domain/registro'
import { LocalidadeProvider } from '@/features/localidade/LocalidadeProvider'
import { TelaNovoRegistro } from './TelaNovoRegistro'

type Bloqueio = (opcoes: { repeat: () => void }) => void

// O Expo Router entrega ao mesmo lugar o botão da tela, o Voltar do Android e o gesto do iPhone.
const app = vi.hoisted(() => ({
  pedido: {} as { tipo?: string; data?: string },
  protegida: false,
  bloqueio: undefined as Bloqueio | undefined,
  sair: vi.fn(),
  dismissTo: vi.fn(),
  desligar: vi.fn(),
  repositorios: undefined as unknown,
}))
const tentarSair = () =>
  act(async () => {
    if (app.protegida) app.bloqueio?.({ repeat: app.sair })
    else app.sair()
  })
vi.mock('expo-router', () => ({
  useLocalSearchParams: () => app.pedido,
  useRouter: () => ({ canGoBack: () => true, back: tentarSair, dismissTo: app.dismissTo }),
  usePreventRemove: (protegida: boolean, bloqueio: Bloqueio) => {
    app.protegida = protegida
    app.bloqueio = bloqueio
    return app.desligar
  },
}))
vi.mock('@/features/banco/useRepositorios', () => ({ useRepositorios: () => app.repositorios }))
vi.mock('@/features/perfil/PortaDoPerfil', () => ({ usePerfil: () => ({ id: 'id-1' }) }))

const HOJE = '2026-12-25'
const NOMES: Record<TipoDeRegistro, string> = {
  dia_completo: 'Dia completo',
  dia_encurtado: 'Dia encurtado',
  ficar_em_casa: 'Ficar em casa',
  incidente: 'Incidente',
  conversa: 'Conversa',
  funcionou: 'Funcionou',
}
const NOTA = 'O que aconteceu?'
const LEMBRETE = 'Use funções, como “direção” ou “colega A”. Evite nomes de outras crianças.'

let pasta: string
let conexao: Conexao
let repositorios: Repositorios
let ultimoId = 0

/** Abre o arquivo de novo sem fechar a conexão anterior, como depois de o sistema matar o app. */
async function religarApp() {
  conexao = conexaoDeTeste(join(pasta, 'teste.db'))
  await migrar(conexao)
  repositorios = criarRepositorios(conexao, {
    novoId: () => `id-${++ultimoId}`,
    agora: () => new Date(),
  })
  app.repositorios = repositorios
}

beforeEach(async () => {
  vi.clearAllMocks()
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 25, 15) })
  pasta = mkdtempSync(join(tmpdir(), 'pitoku-'))
  ultimoId = 0
  await religarApp()
  await repositorios.perfis.criar({ apelido: 'Léo', anoEscolar: 8, localidade: 'br' })
  app.pedido = {}
  aberturas.length = 0
  Object.assign(sistema, { modo: 'light', alertas: [], focos: [], anuncios: [] })
  Platform.OS = 'ios'
})
afterEach(() => {
  vi.useRealTimers()
  rmSync(pasta, { recursive: true })
})

// O banco de teste responde em outra volta do laço de eventos.
const esperar = () => act(async () => new Promise<void>((seguir) => setTimeout(seguir, 25)))

/** Tira a tela da pilha, como o Expo Router faz depois de sair. */
let fecharTela: () => void
function Pilha() {
  const [aberta, setAberta] = useState(true)
  useEffect(() => {
    fecharTela = () => setAberta(false)
  }, [])
  return aberta && <TelaNovoRegistro />
}

async function abrir(tipo?: string, data?: string) {
  app.pedido = { tipo, data }
  const tela = await renderizar(
    <LocalidadeProvider>
      <Pilha />
    </LocalidadeProvider>,
  )
  await esperar()
  return tela
}
const tocarEm = async (tela: TestInstance, nome: string) => {
  await tocar(tela, 'Pressable', nome)
  await esperar()
}
const escrever = async (tela: TestInstance, campo: string, texto: string) => {
  await act(async () =>
    (achar(tela, 'TextInput', campo).props.onChangeText as (valor: string) => void)(texto),
  )
  await esperar()
}
const escolher = async (tela: TestInstance, campo: string, opcao: string, antes?: string) => {
  await tocarEm(tela, `${antes ?? 'Não informado'}. ${campo}`)
  await tocarEm(todos(tela, 'Modal')[0]!, opcao)
  expect(todos(tela, 'Modal')).toEqual([])
}
const guardar = (tela: TestInstance) => tocarEm(tela, 'Guardar no diário')
const responder = (rotulo: string) =>
  act(async () => {
    const botao = sistema.alertas.at(-1)!.botoes.find(({ text }) => text === rotulo)
    if (!botao) throw new Error(`Sem a resposta “${rotulo}”`)
    botao.onPress?.()
  })
const guardados = () => repositorios.registros.listar('id-1')
const rascunho = () => repositorios.rascunhos.ler('id-1')
const campos = (tela: TestInstance) =>
  todos(tela, 'TextInput').map(({ props }) => props.accessibilityLabel as string)
const vazio = {
  nota: null,
  papel: null,
  meio: null,
  horasFora: null,
  aguardandoResposta: false,
  respondidaEm: null,
  apoioId: null,
}
const semIds = ({ id: _, perfilId: __, criadoEm: ___, ...dados }: Registro) => dados

describe.each(TIPOS_DE_REGISTRO)('%s', (tipo) => {
  it('é guardado em três passos, sem preencher nada', async () => {
    const tela = await abrir() // Passo 1: Registrar, na barra.
    await tocarEm(tela, NOMES[tipo]) // Passo 2.
    await guardar(tela) // Passo 3.

    const lista = await guardados()
    expect(lista.map(semIds)).toEqual([{ tipo, data: HOJE, ...vazio }])
    expect(app.dismissTo).toHaveBeenCalledExactlyOnceWith({
      pathname: '/',
      params: { guardado: lista[0]!.id },
    })
    expect(app.protegida).toBe(false)
    expect(sistema.alertas).toEqual([])
  })

  it('mostra o lembrete para não citar outras crianças', async () => {
    const tela = await abrir(tipo)
    const nota = todos(tela, 'TextInput').at(-1)!
    expect(nota.props.accessibilityHint).toBe(LEMBRETE)
    achar(tela, 'Text', LEMBRETE)
  })
})

it('vindo de Hoje, abre no tipo e na data tocados', async () => {
  const tela = await abrir('ficar_em_casa', '2026-12-23')
  achar(tela, 'Text', 'Pedido para ficar em casa')
  await guardar(tela)
  expect(await guardados()).toMatchObject([{ tipo: 'ficar_em_casa', data: '2026-12-23' }])
})

it.each([
  ['suspensao', HOJE],
  ['incidente', '2027-01-01'],
  ['incidente', '2026-02-30'],
])('um endereço com tipo %s e data %s não quebra nem guarda no futuro', async (tipo, data) => {
  const tela = await abrir(tipo, data)
  if (tipo === 'suspensao') await tocarEm(tela, 'Incidente')
  await guardar(tela)
  expect(await guardados()).toMatchObject([{ tipo: 'incidente', data: HOJE }])
})

describe('os campos de cada tipo', () => {
  it('dia encurtado: horas, com vírgula, papel e observação', async () => {
    const tela = await abrir('dia_encurtado')
    expect(campos(tela)).toEqual(['Horas fora da escola', 'Observação'])
    await escrever(tela, 'Horas fora da escola', '1,5')
    await escolher(tela, 'Quem participou?', 'Coordenação')
    await escrever(tela, 'Observação', 'Saiu depois do almoço.')
    await guardar(tela)
    expect((await guardados()).map(semIds)).toEqual([
      {
        ...vazio,
        tipo: 'dia_encurtado',
        data: HOJE,
        horasFora: 1.5,
        papel: 'coordenacao',
        nota: 'Saiu depois do almoço.',
      },
    ])
  })

  it('horas que não são um número avisam, levam ao campo e não guardam', async () => {
    const tela = await abrir('dia_encurtado')
    await escrever(tela, 'Horas fora da escola', '30')
    achar(tela, 'Text', 'Escreva um número de 0 a 24, como 1,5.')
    await guardar(tela)
    achar(tela, 'Text', 'Confira as horas fora da escola para guardar.')
    expect(sistema.focos).toEqual(['Horas fora da escola'])
    expect(await guardados()).toEqual([])

    await escrever(tela, 'Horas fora da escola', '3')
    expect(textoDe(tela)).not.toContain('Confira as horas')
    await guardar(tela)
    expect(await guardados()).toMatchObject([{ horasFora: 3 }])
  })

  it('conversa: meio, papel e aguardando resposta', async () => {
    const tela = await abrir('conversa')
    expect(campos(tela)).toEqual(['O que vocês conversaram?'])
    await escolher(tela, 'Meio da conversa', 'WhatsApp')
    await escolher(tela, 'Quem participou?', 'Professor(a)')
    await tocarEm(tela, 'Aguardando resposta')
    await guardar(tela)
    expect(await guardados()).toMatchObject([
      { tipo: 'conversa', meio: 'whatsapp', papel: 'professor', aguardandoResposta: true },
    ])
    expect(await repositorios.registros.listar('id-1', { aguardandoResposta: true })).toHaveLength(
      1,
    )
  })

  it('quem participou é uma lista de papéis, com os nomes do lugar, e pode voltar a ficar em branco', async () => {
    const tela = await abrir('incidente')
    await tocarEm(tela, 'Não informado. Quem participou?')
    const opcoes = todos(tela, 'Pressable').filter(
      ({ props }) => props.accessibilityRole === 'radio',
    )
    expect(opcoes.map(textoDe)).toEqual([
      'Não informado',
      'Professor(a)',
      'Professor(a) do AEE',
      'Profissional de apoio',
      'Direção',
      'Coordenação',
      'Secretaria',
      'Colega A',
      'Outro',
    ])
    await tocarEm(todos(tela, 'Modal')[0]!, 'Colega A')
    await escolher(tela, 'Quem participou?', 'Não informado', 'Colega A')
    await guardar(tela)
    expect(await guardados()).toMatchObject([{ papel: null }])
  })

  it('funcionou: oferece os apoios do plano, sem os arquivados', async () => {
    const { apoios } = repositorios
    expect(textoDe(await abrir('funcionou'))).not.toContain('Qual apoio ajudou?')

    const roteiro = await apoios.criar('id-1', { texto: 'Roteiro visual' })
    await apoios.arquivar((await apoios.criar('id-1', { texto: 'Tempo extra' })).id)
    const tela = await abrir('funcionou')
    await tocarEm(tela, 'Não informado. Qual apoio ajudou?')
    expect(textoDe(todos(tela, 'Modal')[0]!)).not.toContain('Tempo extra')
    await tocarEm(todos(tela, 'Modal')[0]!, 'Roteiro visual')
    await guardar(tela)
    expect(await guardados()).toMatchObject([{ tipo: 'funcionou', apoioId: roteiro.id }])
  })

  it('a data pode mudar, até hoje', async () => {
    Platform.OS = 'android'
    const tela = await abrir('incidente')
    await tocarEm(tela, 'Sexta-feira, 25 de dezembro')
    expect(aberturas[0]!.maximumDate.toDateString()).toBe(new Date(2026, 11, 25).toDateString())
    await act(async () => aberturas[0]!.onValueChange(null, new Date(2026, 11, 22)))
    await guardar(tela)
    expect(await guardados()).toMatchObject([{ data: '2026-12-22' }])
  })

  it('trocar o tipo mantém o que foi escrito e leva só os campos do novo tipo', async () => {
    const tela = await abrir('conversa')
    await escolher(tela, 'Meio da conversa', 'E-mail')
    await escrever(tela, 'O que vocês conversaram?', 'A turma fez uma pausa.')
    await tocarEm(tela, 'Trocar o tipo')
    await tocarEm(tela, 'Incidente')
    expect(achar(tela, 'TextInput', NOTA).props.value).toBe('A turma fez uma pausa.')
    await guardar(tela)
    expect((await guardados()).map(semIds)).toEqual([
      { ...vazio, tipo: 'incidente', data: HOJE, nota: 'A turma fez uma pausa.' },
    ])
  })
})

describe('guardar', () => {
  it('dois toques seguidos guardam um registro só', async () => {
    const tela = await abrir('incidente')
    const botao = achar(tela, 'Pressable', 'Guardar no diário')
    await act(async () => {
      ;(botao.props.onPress as () => void)()
      ;(botao.props.onPress as () => void)()
    })
    await esperar()
    expect(await guardados()).toHaveLength(1)
    expect(app.dismissTo).toHaveBeenCalledOnce()
  })

  it('o mesmo dia completo não é guardado duas vezes', async () => {
    await repositorios.registros.criar('id-1', { tipo: 'dia_completo', data: HOJE })
    const tela = await abrir('dia_completo')
    await guardar(tela)
    achar(tela, 'Text', 'Este dia já está no diário como dia completo.')
    expect(await guardados()).toHaveLength(1)
    expect(app.dismissTo).not.toHaveBeenCalled()
  })

  it('se falhar, avisa, mantém o texto e o rascunho, e a nova tentativa guarda uma vez', async () => {
    const tela = await abrir('incidente')
    await escrever(tela, NOTA, 'O sinal tocou.')
    await conexao.execAsync(
      "CREATE TRIGGER falha BEFORE INSERT ON registro BEGIN SELECT RAISE(ABORT, 'disco cheio'); END",
    )
    await guardar(tela)
    expect(textoDe(tela)).toContain('Não foi possível guardar agora.')
    expect(achar(tela, 'TextInput', NOTA).props.value).toBe('O sinal tocou.')
    expect(await rascunho()).toMatchObject({ nota: 'O sinal tocou.' })
    expect(app.protegida).toBe(true)

    await conexao.execAsync('DROP TRIGGER falha')
    await guardar(tela)
    expect(await guardados()).toHaveLength(1)
    expect(await rascunho()).toBeNull()
  })
})

describe('fechar o app à força', () => {
  it('o registro guardado continua lá', async () => {
    const tela = await abrir('conversa')
    await escrever(tela, 'O que vocês conversaram?', 'Perguntei da prova.')
    await guardar(tela)
    const antes = await guardados()

    await religarApp()

    expect(antes).toHaveLength(1)
    expect(await guardados()).toEqual(antes)
    // O que já está no diário não volta como rascunho.
    expect(textoDe(await abrir('conversa'))).not.toContain('Você já tinha começado')
  })

  it('o rascunho volta como estava, mesmo tocando em outro tipo, e pode ser guardado', async () => {
    const tela = await abrir('dia_encurtado', '2026-12-23')
    await escrever(tela, 'Horas fora da escola', '1,')
    await escolher(tela, 'Quem participou?', 'Direção')
    await escrever(tela, 'Observação', 'A escola ligou e ')

    await religarApp()

    const outra = await abrir('incidente')
    expect(textoDe(outra)).toContain('Você já tinha começado este registro.')
    achar(outra, 'Text', 'Dia encurtado')
    achar(outra, 'Pressable', 'Quarta-feira, 23 de dezembro')
    achar(outra, 'Pressable', 'Direção. Quem participou?')
    expect(achar(outra, 'TextInput', 'Horas fora da escola').props.value).toBe('1,')
    expect(achar(outra, 'TextInput', 'Observação').props.value).toBe('A escola ligou e ')
    expect(app.protegida).toBe(true)

    await guardar(outra)
    expect(await guardados()).toMatchObject([
      { tipo: 'dia_encurtado', data: '2026-12-23', horasFora: 1, nota: 'A escola ligou e' },
    ])
    expect(await rascunho()).toBeNull()
  })

  it('Começar outro pergunta antes e abre o tipo tocado', async () => {
    await escrever(await abrir('conversa'), 'O que vocês conversaram?', 'Perguntei')
    await religarApp()
    const tela = await abrir('incidente')

    await tocarEm(tela, 'Começar outro')
    await responder('Continuar este')
    expect(await rascunho()).toMatchObject({ nota: 'Perguntei' })

    await tocarEm(tela, 'Começar outro')
    await responder('Começar outro')
    await esperar()
    expect(achar(tela, 'TextInput', NOTA).props.value).toBe('')
    expect(textoDe(tela)).not.toContain('Você já tinha começado')
    expect(await rascunho()).toBeNull()
  })

  it('digitar depressa guarda o texto mais novo', async () => {
    const tela = await abrir('incidente')
    for (const texto of ['O', 'O s', 'O sinal', 'O sinal tocou']) {
      await act(async () =>
        (achar(tela, 'TextInput', NOTA).props.onChangeText as (valor: string) => void)(texto),
      )
    }
    await esperar()
    expect(await rascunho()).toMatchObject({ nota: 'O sinal tocou' })
  })

  it('se o rascunho não puder ser lido, avisa, não grava por cima e deixa tentar de novo', async () => {
    await escrever(await abrir('conversa'), 'O que vocês conversaram?', 'Texto longo antigo')
    await religarApp()
    const ler = vi.spyOn(repositorios.rascunhos, 'ler')
    ler.mockRejectedValueOnce(new Error('ilegível')).mockRejectedValueOnce(new Error('ilegível'))

    const tela = await abrir('incidente')
    for (const tentativa of [1, 2]) {
      expect(ler).toHaveBeenCalledTimes(tentativa)
      achar(tela, 'Text', 'Não foi possível abrir o novo registro agora. Nada foi apagado.')
      expect(campos(tela)).toEqual([])
      expect(textoDe(tela)).not.toContain('Guardar no diário')
      await tocarEm(tela, 'Tentar de novo')
    }

    expect(textoDe(tela)).not.toContain('Não foi possível')
    expect(textoDe(tela)).toContain('Você já tinha começado este registro.')
    expect(achar(tela, 'TextInput', 'O que vocês conversaram?').props.value).toBe(
      'Texto longo antigo',
    )
    expect(await rascunho()).toMatchObject({ tipo: 'conversa', nota: 'Texto longo antigo' })
  })

  it('trocar para um tipo que esconde os campos não os tira do rascunho', async () => {
    const tela = await abrir('dia_encurtado')
    await escrever(tela, 'Horas fora da escola', '1,5')
    await tocarEm(tela, 'Trocar o tipo')
    await tocarEm(tela, 'Dia completo')
    expect(app.protegida).toBe(false)

    await religarApp()

    const outra = await abrir()
    await tocarEm(outra, 'Trocar o tipo')
    await tocarEm(outra, 'Dia encurtado')
    expect(achar(outra, 'TextInput', 'Horas fora da escola').props.value).toBe('1,5')
  })
})

describe('sair', () => {
  it.each(['', '   '])('sem nada escrito (%j), sai sem perguntar e sem rascunho', async (texto) => {
    const tela = await abrir('incidente')
    await escrever(tela, NOTA, texto)
    await tocarEm(tela, 'Fechar')
    expect(app.sair).toHaveBeenCalledOnce()
    expect(sistema.alertas).toEqual([])
    expect(await rascunho()).toBeNull()
  })

  it.each(['na hora', 'depois de reabrir o app'])(
    'só com campos que o tipo não mostra, sai sem perguntar e sem rascunho: %s',
    async (quando) => {
      let tela = await abrir('dia_encurtado')
      await escrever(tela, 'Horas fora da escola', '1,5')
      await tocarEm(tela, 'Trocar o tipo')
      await tocarEm(tela, 'Dia completo')
      expect(await rascunho()).toMatchObject({ tipo: 'dia_completo', horasFora: '1,5' })
      if (quando !== 'na hora') {
        await religarApp()
        tela = await abrir()
      }

      await tocarEm(tela, 'Fechar')
      await act(async () => fecharTela())
      await esperar()

      expect(app.sair).toHaveBeenCalledOnce()
      expect(sistema.alertas).toEqual([])
      expect(await rascunho()).toBeNull()
    },
  )

  it('se a tela fechar sem a pergunta, o que está à vista continua no rascunho', async () => {
    await escrever(await abrir('incidente'), NOTA, 'Exemplo inventado')
    await act(async () => fecharTela())
    await esperar()
    expect(await rascunho()).toMatchObject({ nota: 'Exemplo inventado' })
  })

  it('com texto, pergunta antes de sair e fica se a pessoa quiser continuar', async () => {
    const tela = await abrir('incidente')
    await escrever(tela, NOTA, 'Exemplo inventado')
    await tocarEm(tela, 'Fechar')
    expect(sistema.alertas).toMatchObject([{ titulo: 'Sair sem guardar?' }])

    await responder('Continuar escrevendo')

    expect(app.sair).not.toHaveBeenCalled()
    expect(app.protegida).toBe(true)
    expect(achar(tela, 'TextInput', NOTA).props.value).toBe('Exemplo inventado')
    expect(await rascunho()).toMatchObject({ nota: 'Exemplo inventado' })
  })

  it('com texto, sai quando a pessoa confirma, e o rascunho é apagado', async () => {
    const tela = await abrir('incidente')
    await escrever(tela, NOTA, 'Exemplo inventado')
    await tentarSair()
    await responder('Sair sem guardar')
    await esperar()
    expect(app.sair).toHaveBeenCalledOnce()
    expect(app.protegida).toBe(false)
    expect(await rascunho()).toBeNull()
  })

  it('depois de guardar, libera a saída sem perguntar', async () => {
    const tela = await abrir('incidente')
    await escrever(tela, NOTA, 'Exemplo inventado')
    expect(app.protegida).toBe(true)
    await guardar(tela)
    expect(app.desligar).toHaveBeenCalledOnce()
    expect(app.protegida).toBe(false)
    expect(app.desligar.mock.invocationCallOrder[0]).toBeLessThan(
      app.dismissTo.mock.invocationCallOrder[0]!,
    )
    expect(sistema.alertas).toEqual([])
  })
})

it.each(['light', 'dark'] as const)('contraste AA no modo %s', async (modo) => {
  sistema.modo = modo
  await escrever(await abrir('dia_encurtado'), 'Horas fora da escola', '99')
  const tela = await abrir()
  await guardar(tela)
  for (const pressed of [false, true]) {
    for (const texto of todos(tela, 'Text')) {
      const cor = estiloDe(texto).color as string
      expect(contraste(cor, fundoDe(texto, pressed)), textoDe(texto)).toBeGreaterThanOrEqual(4.5)
    }
  }
})
