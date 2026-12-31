import { act, useEffect } from 'react'
import type { TestInstance } from 'test-renderer'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { contraste } from '../../../tests/apoio/contraste'
import { aberturas } from '../../../tests/apoio/datetimepicker'
import { ancestrais, ehVeu, fundoDe } from '../../../tests/apoio/fundo'
import { mudarEstadoDoApp, Platform, sistema } from '../../../tests/apoio/react-native'
import { achar, estiloDe, renderizar, textoDe, tocar, todos } from '../../../tests/apoio/renderizar'
import { conexaoDeTeste } from '@/data/banco/conexao-de-teste'
import { migrar } from '@/data/banco/migrar'
import { criarRepositorios, type Repositorios } from '@/data/repositorios'
import type { NovoRegistro } from '@/domain/registro'
import { LocalidadeProvider } from '@/features/localidade/LocalidadeProvider'
import { TelaDiario } from './TelaDiario'
import { TelaRegistro } from './TelaRegistro'

// As telas sobre um SQLite de verdade. A navegação e o calendário do sistema são de mentira.
const app = vi.hoisted(() => ({
  navigate: vi.fn(),
  canGoBack: () => true,
  back: vi.fn(),
  setParams: vi.fn(),
  id: '',
  foco: undefined as undefined | (() => void),
  repositorios: undefined as unknown,
  perfil: { id: '', apelido: 'Léo' },
}))
vi.mock('expo-router', () => ({
  useRouter: () => app,
  useLocalSearchParams: () => ({ id: app.id }),
  useFocusEffect: (efeito: () => void) => {
    app.foco = efeito
    useEffect(efeito, [efeito])
  },
}))
vi.mock('@/features/banco/useRepositorios', () => ({ useRepositorios: () => app.repositorios }))
vi.mock('@/features/perfil/PortaDoPerfil', () => ({ usePerfil: () => app.perfil }))

let repositorios: Repositorios

beforeEach(async () => {
  vi.clearAllMocks()
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 25, 15) })
  const conexao = conexaoDeTeste()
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
  aberturas.length = 0
  Object.assign(sistema, { modo: 'light', fontScale: 1, largura: 390, anuncios: [] })
  Platform.OS = 'ios'
})
afterEach(() => vi.useRealTimers())

// O banco de teste responde em outra volta do laço de eventos.
const esperar = () => act(async () => new Promise<void>((seguir) => setTimeout(seguir, 20)))

async function abrir(Tela: () => React.ReactNode) {
  const tela = await renderizar(
    <LocalidadeProvider>
      <Tela />
    </LocalidadeProvider>,
  )
  await esperar()
  return tela
}
const abrirDiario = () => abrir(TelaDiario)
const abrirRegistro = (id: string) => {
  app.id = id
  return abrir(TelaRegistro)
}
const tocarEm = async (tela: TestInstance, nome: string) => {
  await tocar(tela, 'Pressable', nome)
  await esperar()
}
const criar = (novo: NovoRegistro) => repositorios.registros.criar(app.perfil.id, novo)
const criarExemplos = async () => ({
  antiga: await criar({ tipo: 'conversa', data: '2025-11-02', nota: 'Combinado.' }),
  incidente: await criar({ tipo: 'incidente', data: '2026-12-10', nota: 'O sinal tocou.' }),
  pendente: await criar({
    tipo: 'conversa',
    data: '2026-12-10',
    nota: 'Pedi a ata.',
    aguardandoResposta: true,
  }),
  funcionou: await criar({ tipo: 'funcionou', data: '2026-12-24', nota: 'O roteiro ajudou.' }),
})

const tem = (tela: TestInstance, texto: string) =>
  todos(tela, 'Text').some((no) => textoDe(no) === texto)
const temBotao = (tela: TestInstance, nome: string) =>
  todos(tela, 'Pressable').some((no) => textoDe(no) === nome)
const NOTAS = ['O roteiro ajudou.', 'Pedi a ata.', 'O sinal tocou.', 'Combinado.']
/** As notas na tela, na ordem da lista. */
const notas = (tela: TestInstance) =>
  todos(tela, 'Text')
    .map(textoDe)
    .filter((texto) => NOTAS.includes(texto))
const escolherTipo = async (tela: TestInstance, atual: string, novo: string) => {
  await tocarEm(tela, `${atual}. Tipo de registro`)
  await tocar(todos(tela, 'Modal')[0]!, 'Pressable', novo)
  await esperar()
}

describe('a lista', () => {
  it('vai do mais recente ao mais antigo, com um título por dia', async () => {
    await criarExemplos()
    const tela = await abrirDiario()
    expect(notas(tela)).toEqual(NOTAS)
    const titulos = todos(tela, 'Text').filter((no) => no.props.accessibilityRole === 'header')
    expect(titulos.map(textoDe)).toEqual([
      'Diário',
      'Quinta-feira, 24 de dezembro',
      'Quinta-feira, 10 de dezembro',
      'Domingo, 2 de novembro de 2025',
    ])
  })

  it('é virtualizada, sem outra rolagem em volta que a obrigue a montar tudo', async () => {
    await criarExemplos()
    const [lista] = todos(await abrirDiario(), 'SectionList')
    expect(ancestrais(lista!).map(({ type }) => type)).not.toContain('ScrollView')
  })

  it('abre o detalhe do registro tocado', async () => {
    const { incidente } = await criarExemplos()
    const tela = await abrirDiario()
    await tocarEm(tela, 'IncidenteO sinal tocou.')
    expect(app.navigate).toHaveBeenCalledExactlyOnceWith({
      pathname: '/registro/[id]',
      params: { id: incidente.id },
    })
  })

  it('vazia, convida a começar pelo que ajudou, sem falar de filtros', async () => {
    const tela = await abrirDiario()
    expect(tem(tela, 'Nenhum registro ainda')).toBe(true)
    expect(temBotao(tela, 'Limpar filtros')).toBe(false)
    await tocarEm(tela, 'Novo registro')
    expect(app.navigate).toHaveBeenCalledExactlyOnceWith('/novo-registro')
  })

  it('se não der para ler, avisa em vez de parecer vazia, e deixa tentar de novo', async () => {
    await criarExemplos()
    vi.spyOn(repositorios.registros, 'listar').mockRejectedValueOnce(new Error('ilegível'))
    const tela = await abrirDiario()
    expect(tem(tela, 'Não foi possível abrir o diário agora. Nada foi apagado.')).toBe(true)
    expect(tem(tela, 'Nenhum registro ainda')).toBe(false)
    await tocarEm(tela, 'Tentar de novo')
    expect(notas(tela)).toEqual(NOTAS)
  })
})

describe('os filtros', () => {
  it('funcionam juntos e saem com um toque', async () => {
    await criarExemplos()
    const tela = await abrirDiario()

    await escolherTipo(tela, 'Todos os tipos', 'Conversa com a escola')
    expect(notas(tela)).toEqual(['Pedi a ata.', 'Combinado.'])
    expect(tem(tela, 'Conversa com a escola: 2 registros')).toBe(true)

    await tocarEm(tela, 'Aguardando resposta')
    expect(notas(tela)).toEqual(['Pedi a ata.'])
    expect(sistema.anuncios).toEqual([
      'Conversa com a escola: 2 registros',
      'Conversa com a escola, aguardando resposta: 1 registro',
    ])

    // O segundo filtro não solta o primeiro: um incidente nunca aguarda resposta.
    await escolherTipo(tela, 'Conversa com a escola', 'Incidente')
    expect(notas(tela)).toEqual([])
    expect(tem(tela, 'Incidente, aguardando resposta: nenhum registro')).toBe(true)

    await tocarEm(tela, 'Limpar filtros')
    expect(notas(tela)).toEqual(NOTAS)
    expect(temBotao(tela, 'Limpar filtros')).toBe(false)
    achar(tela, 'Pressable', 'Todos os tipos. Tipo de registro')
  })

  it('cada filtro sem resultado tem o próprio texto', async () => {
    await criar({ tipo: 'funcionou', data: '2026-12-24' })
    const tela = await abrirDiario()
    await tocarEm(tela, 'Aguardando resposta')
    expect(tem(tela, 'Nenhuma conversa aguardando resposta')).toBe(true)
    await tocarEm(tela, 'Limpar filtros')
    await escolherTipo(tela, 'Todos os tipos', 'Incidente')
    expect(tem(tela, 'Incidente: nenhum registro')).toBe(true)
    expect(temBotao(tela, 'Novo registro')).toBe(false)
  })

  it('sem conversa pendente, não manda trocar de tipo quem já escolheu Conversa', async () => {
    await criar({ tipo: 'conversa', data: '2026-12-24' })
    const tela = await abrirDiario()
    await tocarEm(tela, 'Aguardando resposta')
    await escolherTipo(tela, 'Todos os tipos', 'Conversa com a escola')
    expect(tem(tela, 'Nenhuma conversa aguardando resposta')).toBe(true)
    expect(textoDe(tela)).not.toContain('Escolha outro tipo')
  })

  it('trocar de tipo é anunciado mesmo quando a quantidade não muda', async () => {
    await criarExemplos()
    const tela = await abrirDiario()
    await escolherTipo(tela, 'Todos os tipos', 'Incidente')
    await escolherTipo(tela, 'Incidente', 'Algo que funcionou')
    await escolherTipo(tela, 'Algo que funcionou', 'Dia completo')
    await escolherTipo(tela, 'Dia completo', 'Dia encurtado')
    expect(sistema.anuncios).toEqual([
      'Incidente: 1 registro',
      'Algo que funcionou: 1 registro',
      'Dia completo: nenhum registro',
      'Dia encurtado: nenhum registro',
    ])
  })

  it('uma leitura lenta não mostra o filtro anterior', async () => {
    await criarExemplos()
    const tela = await abrirDiario()
    const listar = repositorios.registros.listar
    let soltar!: () => void
    vi.spyOn(repositorios.registros, 'listar').mockImplementationOnce(async (...pedido) => {
      await new Promise<void>((seguir) => (soltar = seguir))
      return listar(...pedido)
    })
    await tocarEm(tela, 'Aguardando resposta')
    await tocarEm(tela, 'Limpar filtros')
    await act(async () => soltar())
    await esperar()
    expect(notas(tela)).toEqual(NOTAS)
  })
})

it('uma conversa respondida sai das pendências e continua no diário', async () => {
  const { pendente } = await criarExemplos()
  const diario = await abrirDiario()
  await tocarEm(diario, 'Aguardando resposta')
  expect(notas(diario)).toEqual(['Pedi a ata.'])
  const voltar = app.foco!

  await tocarEm(await abrirRegistro(pendente.id), 'Marcar como respondida')
  await act(async () => voltar())
  await esperar()
  expect(tem(diario, 'Nenhuma conversa aguardando resposta')).toBe(true)

  await tocarEm(diario, 'Limpar filtros')
  expect(notas(diario)).toEqual(NOTAS)
})

describe('o detalhe', () => {
  it('mostra tudo o que foi informado, e só isso', async () => {
    const encurtado = await criar({
      tipo: 'dia_encurtado',
      data: '2026-12-10',
      horasFora: 1.5,
      papel: 'direcao',
    })
    const tela = await abrirRegistro(encurtado.id)
    const texto = textoDe(tela)
    expect(texto).toContain('Dia encurtado')
    expect(texto).toContain('DataQuinta-feira, 10 de dezembro')
    expect(texto).toContain('Horas fora da escola1,5')
    expect(texto).toContain('Quem participou?Direção')
    expect(texto).not.toContain('Observação')
    expect(texto).not.toContain('Respondida em')
    expect(temBotao(tela, 'Marcar como respondida')).toBe(false)
  })

  it('mostra a nota inteira e o apoio, mesmo arquivado', async () => {
    const apoio = await repositorios.apoios.criar(app.perfil.id, { texto: 'Roteiro visual' })
    await repositorios.apoios.arquivar(apoio.id)
    const nota = 'Leu a rotina com calma. '.repeat(20).trim()
    const { id } = await criar({ tipo: 'funcionou', data: '2026-12-10', apoioId: apoio.id, nota })
    const tela = await abrirRegistro(id)
    expect(textoDe(tela)).toContain('Qual apoio ajudou?Roteiro visual')
    expect(tem(tela, nota)).toBe(true)
  })

  it('um endereço de um registro que não existe explica, sem oferecer nada', async () => {
    const tela = await abrirRegistro('nenhum')
    expect(tem(tela, 'Este registro não está no diário.')).toBe(true)
  })

  it('se não der para ler, avisa e deixa tentar de novo', async () => {
    const { incidente } = await criarExemplos()
    vi.spyOn(repositorios.registros, 'porId').mockRejectedValueOnce(new Error('ilegível'))
    const tela = await abrirRegistro(incidente.id)
    expect(tem(tela, 'Não foi possível abrir o registro agora. Nada foi apagado.')).toBe(true)
    await tocarEm(tela, 'Tentar de novo')
    expect(tem(tela, 'O sinal tocou.')).toBe(true)
  })
})

describe('marcar como respondida', () => {
  it('guarda o dia de hoje com um toque e pode ser desfeito', async () => {
    const { pendente } = await criarExemplos()
    const tela = await abrirRegistro(pendente.id)
    await tocarEm(tela, 'Marcar como respondida')
    expect(await repositorios.registros.porId(pendente.id)).toEqual({
      ...pendente,
      aguardandoResposta: false,
      respondidaEm: '2026-12-25',
    })
    expect(textoDe(tela)).toContain('Respondida emSexta-feira, 25 de dezembro')
    expect(tem(tela, 'Aguardando resposta')).toBe(false)
    expect(sistema.anuncios).toEqual(['Conversa respondida. Ela continua no diário.'])

    await tocarEm(tela, 'Desfazer')
    expect(await repositorios.registros.porId(pendente.id)).toEqual(pendente)
    expect(temBotao(tela, 'Marcar como respondida')).toBe(true)
    expect(temBotao(tela, 'Desfazer')).toBe(false)
  })

  it('aceita outro dia, do dia da conversa até hoje', async () => {
    Platform.OS = 'android'
    const { pendente } = await criarExemplos()
    const tela = await abrirRegistro(pendente.id)
    await tocarEm(tela, 'Sexta-feira, 25 de dezembro')
    const { minimumDate, maximumDate, onValueChange } = aberturas[0]!
    expect(minimumDate!.toDateString()).toBe(new Date(2026, 11, 10).toDateString())
    expect(maximumDate.toDateString()).toBe(new Date(2026, 11, 25).toDateString())
    await act(async () => onValueChange(null, new Date(2026, 11, 14)))
    await tocarEm(tela, 'Marcar como respondida')
    expect(await repositorios.registros.porId(pendente.id)).toMatchObject({
      respondidaEm: '2026-12-14',
    })
  })

  it('ao voltar ao app no dia seguinte, o dia da resposta é o novo', async () => {
    const { pendente } = await criarExemplos()
    const tela = await abrirRegistro(pendente.id)
    vi.setSystemTime(new Date(2026, 11, 26, 8))
    await act(async () => mudarEstadoDoApp('active'))
    achar(tela, 'Pressable', 'Sábado, 26 de dezembro')
  })

  it('dois toques seguidos criam uma versão só', async () => {
    const { pendente } = await criarExemplos()
    const tela = await abrirRegistro(pendente.id)
    const marcar = achar(tela, 'Pressable', 'Marcar como respondida').props.onPress as () => void
    await act(async () => {
      marcar()
      marcar()
    })
    await esperar()
    expect(await repositorios.registros.versoes(pendente.id)).toHaveLength(1)
  })

  it('se não der para guardar, avisa e a conversa continua aguardando', async () => {
    const { pendente } = await criarExemplos()
    const tela = await abrirRegistro(pendente.id)
    vi.spyOn(repositorios.registros, 'editar').mockRejectedValueOnce(new Error('cheio'))
    await tocarEm(tela, 'Marcar como respondida')
    expect(textoDe(tela)).toContain('Não foi possível marcar agora.')
    expect(tem(tela, 'Aguardando resposta')).toBe(true)
    await tocarEm(tela, 'Marcar como respondida')
    expect(textoDe(tela)).not.toContain('Não foi possível marcar agora.')
    expect(await repositorios.registros.porId(pendente.id)).toMatchObject({
      respondidaEm: '2026-12-25',
    })
  })
})

describe.each(['light', 'dark'] as const)('modo %s', (modo) => {
  it.each([false, true])('contraste AA e alvos de toque, pressionados: %s', async (pressed) => {
    sistema.modo = modo
    const { pendente } = await criarExemplos()
    const diario = await abrirDiario()
    await tocarEm(diario, 'Aguardando resposta')
    const detalhe = await abrirRegistro(pendente.id)
    for (const tela of [diario, detalhe]) {
      for (const texto of todos(tela, 'Text')) {
        const cor = estiloDe(texto).color as string
        expect(contraste(cor, fundoDe(texto, pressed)), textoDe(texto)).toBeGreaterThanOrEqual(4.5)
      }
      for (const icone of todos(tela, 'Svg')) {
        const cor = icone.props.stroke as string
        expect(contraste(cor, fundoDe(icone, pressed)), 'ícone').toBeGreaterThanOrEqual(3)
      }
      for (const alvo of todos(tela, 'Pressable').filter((no) => !ehVeu(no))) {
        expect(estiloDe(alvo).minHeight, textoDe(alvo)).toBeGreaterThanOrEqual(48)
      }
    }
  })
})
