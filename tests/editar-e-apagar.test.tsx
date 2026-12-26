import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { act, useEffect, useSyncExternalStore } from 'react'
import type { TestInstance } from 'test-renderer'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { Conexao } from '@/data/banco/conexao'
import { conexaoDeTeste } from '@/data/banco/conexao-de-teste'
import { migrar } from '@/data/banco/migrar'
import { criarRepositorios, type Repositorios } from '@/data/repositorios'
import type { NovoRegistro } from '@/domain/registro'
import { LocalidadeProvider } from '@/features/localidade/LocalidadeProvider'
import TelaRegistro from '../app/registro/[id]'
import TelaEditarRegistro from '../app/registro/[id]/editar'
import { contraste } from './apoio/contraste'
import { aberturas } from './apoio/datetimepicker'
import { ehVeu, fundoDe } from './apoio/fundo'
import { mudarEstadoDoApp, Platform, sistema } from './apoio/react-native'
import { achar, estiloDe, renderizar, textoDe, tocar, todos } from './apoio/renderizar'

// O registro e a edição, uma tela sobre a outra, com um SQLite em arquivo. A pilha é de mentira.
type Rota = { tela: 'registro' | 'editar' | 'fora'; id: string; editado?: string }
type Bloqueio = (opcoes: { repeat: () => void }) => void

const app = vi.hoisted(() => ({
  rota: { tela: 'fora', id: '' } as Rota,
  aoIr: undefined as undefined | (() => void),
  ir(mudanca: Partial<Rota>) {
    app.rota = { ...app.rota, ...mudanca }
    app.aoIr?.()
  },
  protegida: false,
  bloqueio: undefined as Bloqueio | undefined,
  repositorios: undefined as unknown,
}))
const rota = () => app.rota

vi.mock('expo-router', () => {
  const router = {
    canGoBack: () => true,
    back() {
      const sair = () => app.ir({ tela: rota().tela === 'editar' ? 'registro' : 'fora' })
      if (app.protegida) app.bloqueio?.({ repeat: sair })
      else sair()
    },
    navigate: ({ pathname }: { pathname: string }) => {
      expect(pathname).toBe('/registro/[id]/editar')
      app.ir({ tela: 'editar' })
    },
    dismissTo: ({ pathname, params }: { pathname: string; params: object }) => {
      expect(pathname).toBe('/registro/[id]')
      app.ir({ tela: 'registro', ...params })
    },
    setParams: (params: object) => app.ir(params),
  }
  return {
    useRouter: () => router,
    useLocalSearchParams: () => ({ id: rota().id, editado: rota().editado }),
    useFocusEffect: (efeito: () => void | (() => void)) => {
      // Só o registro usa: na pilha, ele perde o foco para a edição.
      const comFoco = rota().tela === 'registro'
      useEffect(() => (comFoco ? efeito() : undefined), [comFoco, efeito])
    },
    usePreventRemove: (protegida: boolean, bloqueio: Bloqueio) => {
      app.protegida = protegida
      app.bloqueio = bloqueio
      return () => void (app.protegida = false)
    },
  }
})
vi.mock('@/features/banco/useRepositorios', () => ({ useRepositorios: () => app.repositorios }))
vi.mock('@/features/perfil/PortaDoPerfil', () => ({ usePerfil: () => ({ id: 'id-1' }) }))

const ouvir = (aoIr: () => void) => {
  app.aoIr = aoIr
  return () => undefined
}
function Pilha() {
  const { tela } = useSyncExternalStore(ouvir, rota)
  if (tela === 'fora') return null
  return (
    <>
      <TelaRegistro />
      {tela === 'editar' && <TelaEditarRegistro />}
    </>
  )
}

let pasta: string
let conexao: Conexao
let repositorios: Repositorios
let ultimoId = 0

/** Comandos que o banco ainda não respondeu. */
let pendentes = 0
const contando = (banco: Conexao): Conexao => {
  const contar = async <T,>(resposta: Promise<T>) => {
    pendentes++
    return resposta.finally(() => pendentes--)
  }
  return {
    execAsync: (sql) => contar(banco.execAsync(sql)),
    runAsync: (sql, valores) => contar(banco.runAsync(sql, valores)),
    getFirstAsync: (sql, valores) => contar(banco.getFirstAsync(sql, valores)),
    getAllAsync: (sql, valores) => contar(banco.getAllAsync(sql, valores)),
  }
}

/** Abre o arquivo de novo sem fechar a conexão anterior, como depois de o sistema matar o app. */
async function religarApp() {
  conexao = contando(conexaoDeTeste(join(pasta, 'teste.db')))
  // O SQLCipher sempre liga isto: o que sai de uma tabela é coberto com zeros no arquivo.
  await conexao.execAsync('PRAGMA secure_delete = ON')
  await migrar(conexao)
  repositorios = criarRepositorios(conexao, {
    novoId: () => `id-${++ultimoId}`,
    agora: () => new Date(),
  })
  app.repositorios = repositorios
}

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 25, 15) })
  pasta = mkdtempSync(join(tmpdir(), 'pitoku-'))
  ultimoId = 0
  await religarApp()
  await repositorios.perfis.criar({ apelido: 'Léo', anoEscolar: 8, localidade: 'br' })
  app.protegida = false
  aberturas.length = 0
  Object.assign(sistema, { modo: 'light', alertas: [], focos: [], anuncios: [] })
  Platform.OS = 'android'
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
  rmSync(pasta, { recursive: true })
})

/** Até o banco ficar quieto por algumas voltas do laço de eventos. */
const esperar = () =>
  act(async () => {
    for (let quietas = 0; quietas < 5; quietas = pendentes ? 0 : quietas + 1) {
      await new Promise((seguir) => setImmediate(seguir))
    }
  })
const criar = (novo: NovoRegistro) => repositorios.registros.criar('id-1', novo)
const porId = (id: string) => repositorios.registros.porId(id)
const versoes = (id: string) => repositorios.registros.versoes(id)

async function abrir(id: string) {
  app.rota = { tela: 'registro', id }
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
const tem = (tela: TestInstance, nome: string) =>
  todos(tela, 'Pressable').some((no) => textoDe(no) === nome)
const escrever = (tela: TestInstance, campo: string, texto: string) =>
  act(async () =>
    (achar(tela, 'TextInput', campo).props.onChangeText as (valor: string) => void)(texto),
  )
const escolherData = async (tela: TestInstance, botao: string, dia: Date) => {
  await tocarEm(tela, botao)
  await act(async () => aberturas.at(-1)!.onValueChange(null, dia))
}
const abrirEdicao = async (id: string) => {
  const tela = await abrir(id)
  await tocarEm(tela, 'Editar')
  return tela
}
const guardar = (tela: TestInstance) => tocarEm(tela, 'Guardar alterações')

const NOTA = 'O que aconteceu?'
const incidente: NovoRegistro = {
  tipo: 'incidente',
  data: '2026-12-10',
  nota: 'O sinal tocou.',
  papel: 'direcao',
}
const respondida: NovoRegistro = {
  tipo: 'conversa',
  data: '2026-12-10',
  nota: 'Pedi a ata.',
  meio: 'email',
  respondidaEm: '2026-12-14',
}

describe('editar', () => {
  it('corrige a nota e mostra como estava antes, com o dia e a hora', async () => {
    const registro = await criar(incidente)
    const tela = await abrirEdicao(registro.id)
    expect(achar(tela, 'TextInput', NOTA).props.value).toBe('O sinal tocou.')
    vi.setSystemTime(new Date(2026, 11, 25, 15, 7))
    await escrever(tela, NOTA, 'O sinal tocou duas vezes.')
    await guardar(tela)

    expect(rota()).toMatchObject({ tela: 'registro', editado: undefined })
    expect(textoDe(tela)).toContain('Registro atualizado.')
    expect(tem(tela, 'Desfazer')).toBe(false)
    expect(await porId(registro.id)).toEqual({ ...registro, nota: 'O sinal tocou duas vezes.' })
    achar(tela, 'Text', 'O sinal tocou duas vezes.')

    expect(textoDe(tela)).not.toContain('Como estava até')
    await tocarEm(tela, 'Ver a versão anterior')
    achar(tela, 'Text', 'Como estava até sexta-feira, 25 de dezembro, 15:07')
    achar(tela, 'Text', 'O sinal tocou.')
    await tocarEm(tela, 'Esconder versões anteriores')
    expect(textoDe(tela)).not.toContain('Como estava até')
  })

  it('muda qualquer campo, também o tipo, a data e o dia da resposta', async () => {
    const { id } = await criar(incidente)
    const tela = await abrirEdicao(id)
    await escolherData(tela, 'Quinta-feira, 10 de dezembro', new Date(2026, 11, 8))
    await tocarEm(tela, 'Trocar o tipo')
    await tocarEm(tela, 'Conversa')
    await tocarEm(tela, 'Não informado. Meio da conversa')
    await tocarEm(todos(tela, 'Modal')[0]!, 'Bilhete')
    await tocarEm(tela, 'Direção. Quem participou?')
    await tocarEm(todos(tela, 'Modal')[0]!, 'Não informado')
    await escrever(tela, 'O que vocês conversaram?', 'Veio um bilhete.')
    await tocarEm(tela, 'Respondida')
    await escolherData(tela, 'Sexta-feira, 25 de dezembro', new Date(2026, 11, 9))
    expect(aberturas.at(-1)!.minimumDate!.toDateString()).toBe(new Date(2026, 11, 8).toDateString())
    await guardar(tela)

    expect(await porId(id)).toMatchObject({
      tipo: 'conversa',
      data: '2026-12-08',
      nota: 'Veio um bilhete.',
      papel: null,
      meio: 'bilhete',
      aguardandoResposta: false,
      respondidaEm: '2026-12-09',
    })
    await tocarEm(tela, 'Ver a versão anterior')
    expect(textoDe(tela)).toContain('IncidenteDataQuinta-feira, 10 de dezembro')
  })

  it('muda as horas e o apoio, que aparece mesmo arquivado', async () => {
    const { id } = await criar({ tipo: 'dia_encurtado', data: '2026-12-10', horasFora: 1.5 })
    const encurtado = await abrirEdicao(id)
    expect(achar(encurtado, 'TextInput', 'Horas fora da escola').props.value).toBe('1,5')
    await escrever(encurtado, 'Horas fora da escola', '2,25')
    await guardar(encurtado)
    expect(await porId(id)).toMatchObject({ horasFora: 2.25 })

    const apoio = await repositorios.apoios.criar('id-1', { texto: 'Roteiro visual' })
    await repositorios.apoios.arquivar(apoio.id)
    const ajudou = await criar({ tipo: 'funcionou', data: '2026-12-10', apoioId: apoio.id })
    const tela = await abrirEdicao(ajudou.id)
    await tocarEm(tela, 'Roteiro visual. Qual apoio ajudou?')
    await tocarEm(todos(tela, 'Modal')[0]!, 'Não informado')
    await guardar(tela)
    expect(await porId(ajudou.id)).toMatchObject({ apoioId: null })
    await tocarEm(tela, 'Ver a versão anterior')
    expect(textoDe(tela)).toContain('Qual apoio ajudou?Roteiro visual')
  })

  it('a versão que aguardava resposta diz isso por escrito', async () => {
    const { id } = await criar({ tipo: 'conversa', data: '2026-12-10', aguardandoResposta: true })
    const tela = await abrir(id)
    await tocarEm(tela, 'Marcar como respondida')
    expect(textoDe(tela)).not.toContain('Aguardando resposta')
    await tocarEm(tela, 'Ver a versão anterior')
    expect(textoDe(tela)).toContain('Aguardando resposta')
  })

  it('mostra todas as versões, da mais recente à mais antiga', async () => {
    const { id } = await criar(incidente)
    await repositorios.registros.editar(id, { nota: 'Segunda' })
    vi.setSystemTime(new Date(2026, 11, 25, 16))
    await repositorios.registros.editar(id, { nota: 'Terceira' })
    const tela = await abrir(id)
    await tocarEm(tela, 'Ver as 2 versões anteriores')
    const texto = textoDe(tela)
    expect(texto.indexOf('Segunda')).toBeGreaterThan(texto.indexOf('Terceira'))
    expect(texto.indexOf('O sinal tocou.')).toBeGreaterThan(texto.indexOf('Segunda'))
  })

  it('guardar sem mudar nada volta sem criar versão nem dizer que mudou', async () => {
    const { id } = await criar(respondida)
    const tela = await abrirEdicao(id)
    await guardar(tela)
    expect(rota().tela).toBe('registro')
    expect(await versoes(id)).toEqual([])
    expect(textoDe(tela)).not.toContain('Registro atualizado.')
  })

  it('dois toques seguidos criam uma versão só', async () => {
    const { id } = await criar(incidente)
    const tela = await abrirEdicao(id)
    await escrever(tela, NOTA, 'Outra')
    const botao = achar(tela, 'Pressable', 'Guardar alterações').props.onPress as () => void
    await act(async () => {
      botao()
      botao()
    })
    await esperar()
    expect(await versoes(id)).toHaveLength(1)
  })

  it('horas que não são um número e a resposta antes da conversa avisam e não guardam', async () => {
    const encurtado = await criar({ tipo: 'dia_encurtado', data: '2026-12-10' })
    const horas = await abrirEdicao(encurtado.id)
    await escrever(horas, 'Horas fora da escola', '30')
    await guardar(horas)
    achar(horas, 'Text', 'Confira as horas fora da escola para guardar.')

    const conversa = await criar(respondida)
    const tela = await abrirEdicao(conversa.id)
    await escolherData(tela, 'Quinta-feira, 10 de dezembro', new Date(2026, 11, 20))
    await guardar(tela)
    achar(tela, 'Text', 'O dia da resposta ficou antes da conversa. Confira as duas datas.')
    expect(await porId(conversa.id)).toEqual(conversa)
    expect(await porId(encurtado.id)).toEqual(encurtado)
  })

  it('não cria um segundo dia completo na mesma data, e deixa editar o que já existe', async () => {
    const completo = await criar({ tipo: 'dia_completo', data: '2026-12-10' })
    const outro = await criar(incidente)
    const tela = await abrirEdicao(outro.id)
    await tocarEm(tela, 'Trocar o tipo')
    await tocarEm(tela, 'Dia completo')
    await guardar(tela)
    achar(tela, 'Text', 'Este dia já está no diário como dia completo.')
    expect(await porId(outro.id)).toEqual(outro)

    const mesmo = await abrirEdicao(completo.id)
    await escrever(mesmo, 'Observação', 'Foi tranquilo.')
    await guardar(mesmo)
    expect(await porId(completo.id)).toEqual({ ...completo, nota: 'Foi tranquilo.' })
  })

  it('se falhar, avisa, mantém o texto e a nova tentativa guarda uma vez', async () => {
    const registro = await criar(incidente)
    const tela = await abrirEdicao(registro.id)
    await escrever(tela, NOTA, 'Outra')
    vi.spyOn(repositorios.registros, 'editar').mockRejectedValueOnce(new Error('cheio'))
    await guardar(tela)
    expect(textoDe(tela)).toContain('Não foi possível guardar agora.')
    expect(achar(tela, 'TextInput', NOTA).props.value).toBe('Outra')
    expect(await porId(registro.id)).toEqual(registro)
    await guardar(tela)
    expect(await versoes(registro.id)).toHaveLength(1)
  })

  it('sair com mudanças pergunta antes, e sem mudanças não', async () => {
    const registro = await criar(incidente)
    const tela = await abrirEdicao(registro.id)
    await tocarEm(tela, 'Fechar')
    expect(rota().tela).toBe('registro')
    expect(sistema.alertas).toEqual([])

    await tocarEm(tela, 'Editar')
    await escrever(tela, NOTA, 'Outra')
    await tocarEm(tela, 'Fechar')
    expect(sistema.alertas).toMatchObject([{ titulo: 'Sair sem guardar?' }])
    expect(rota().tela).toBe('editar')
    await act(async () => sistema.alertas[0]!.botoes[1]!.onPress!())
    expect(rota().tela).toBe('registro')
    expect(await porId(registro.id)).toEqual(registro)
  })

  it('se o app fechar no meio da edição, o registro continua como estava', async () => {
    const registro = await criar(incidente)
    const tela = await abrirEdicao(registro.id)
    await escrever(tela, NOTA, 'Pela metade')
    await esperar()
    await religarApp()
    expect(await porId(registro.id)).toEqual(registro)
    expect(await repositorios.rascunhos.ler('id-1')).toBeNull()
  })

  it('se não der para ler, avisa e deixa tentar de novo', async () => {
    const { id } = await criar(incidente)
    const tela = await abrir(id)
    vi.spyOn(repositorios.registros, 'porId').mockRejectedValueOnce(new Error('ilegível'))
    await tocarEm(tela, 'Editar')
    achar(tela, 'Text', 'Não foi possível abrir o registro para editar. Nada foi apagado.')
    expect(tem(tela, 'Guardar alterações')).toBe(false)
    await tocarEm(tela, 'Tentar de novo')
    expect(achar(tela, 'TextInput', NOTA).props.value).toBe('O sinal tocou.')
  })
})

describe('apagar', () => {
  const comHistorico = async () => {
    const { id } = await criar({ ...incidente, nota: 'Primeira versão inventada' })
    vi.setSystemTime(new Date(2026, 11, 25, 15, 30))
    await repositorios.registros.editar(id, { nota: 'Segunda versão inventada' })
    return id
  }
  const retrato = async () => [
    await conexao.getAllAsync('SELECT * FROM registro', []),
    await conexao.getAllAsync('SELECT * FROM registro_versao', []),
  ]
  /** Nem nas tabelas, nem em um pedaço livre do arquivo, nem em outro arquivo ao lado. */
  const conferirQueNadaFicou = async () => {
    expect(await retrato()).toEqual([[], []])
    for (const arquivo of readdirSync(pasta)) {
      expect(readFileSync(join(pasta, arquivo)).includes('inventada'), arquivo).toBe(false)
    }
  }

  it('Desfazer devolve o registro igual, com o histórico', async () => {
    const id = await comHistorico()
    const antes = await retrato()
    const tela = await abrir(id)
    await tocarEm(tela, 'Apagar registro')
    achar(tela, 'Text', 'Registro apagado.')
    expect(textoDe(tela)).toContain('Dá para desfazer até você sair desta tela')
    expect(tem(tela, 'Editar')).toBe(false)
    expect(sistema.alertas).toEqual([])

    vi.setSystemTime(new Date(2026, 11, 26, 9))
    await act(async () => mudarEstadoDoApp('active'))
    await tocarEm(tela, 'Desfazer')

    expect(await retrato()).toEqual(antes)
    expect(tem(tela, 'Desfazer')).toBe(false)
    achar(tela, 'Text', 'Segunda versão inventada')
    await tocarEm(tela, 'Ver a versão anterior')
    achar(tela, 'Text', 'Primeira versão inventada')
    achar(tela, 'Text', 'Como estava até sexta-feira, 25 de dezembro, 15:30')
  })

  it('o arquivo tem o texto antes de apagar, então a conferência abaixo vale', async () => {
    await comHistorico()
    await expect(conferirQueNadaFicou()).rejects.toThrow()
    expect(readFileSync(join(pasta, 'teste.db')).includes('inventada')).toBe(true)
  })

  it('durante o prazo, o registro e o histórico já não estão no banco', async () => {
    const tela = await abrir(await comHistorico())
    await tocarEm(tela, 'Apagar registro')
    expect(tem(tela, 'Desfazer')).toBe(true)
    await conferirQueNadaFicou()
  })

  it('se o app fechar durante o prazo, o registro continua apagado e nada fica', async () => {
    const id = await comHistorico()
    await tocarEm(await abrir(id), 'Apagar registro')
    await religarApp()
    await conferirQueNadaFicou()
    const tela = await abrir(id)
    achar(tela, 'Text', 'Este registro não está no diário.')
    expect(tem(tela, 'Desfazer')).toBe(false)
  })

  it.each(['Fechar aviso', 'Voltar'])('%s encerra o prazo, e nada fica', async (botao) => {
    const tela = await abrir(await comHistorico())
    await tocarEm(tela, 'Apagar registro')
    await tocarEm(tela, botao)
    expect(tem(tela, 'Desfazer')).toBe(false)
    expect(textoDe(tela)).not.toContain('Dá para desfazer')
    await conferirQueNadaFicou()
  })

  it('dois toques em Apagar e em Desfazer valem por um', async () => {
    const id = await comHistorico()
    const antes = await retrato()
    const tela = await abrir(id)
    for (const nome of ['Apagar registro', 'Desfazer']) {
      const agir = achar(tela, 'Pressable', nome).props.onPress as () => void
      await act(async () => {
        agir()
        agir()
      })
      await esperar()
      expect(textoDe(tela)).not.toContain('Não foi possível')
    }
    expect(await retrato()).toEqual(antes)
  })

  it('se apagar falhar, avisa e tudo continua', async () => {
    const id = await comHistorico()
    const antes = await retrato()
    const tela = await abrir(id)
    vi.spyOn(repositorios.registros, 'apagar').mockRejectedValueOnce(new Error('cheio'))
    await tocarEm(tela, 'Apagar registro')
    expect(textoDe(tela)).toContain('Não foi possível apagar agora.')
    expect(tem(tela, 'Editar')).toBe(true)
    expect(await retrato()).toEqual(antes)
  })

  it('depois de apagar e de Desfazer, uma leitura que falha não desmente o que foi feito', async () => {
    const id = await comHistorico()
    const antes = await retrato()
    const tela = await abrir(id)
    const falharAoLer = () =>
      vi.spyOn(repositorios.registros, 'porId').mockRejectedValueOnce(new Error('ilegível'))

    falharAoLer()
    await tocarEm(tela, 'Apagar registro')
    achar(tela, 'Text', 'Registro apagado.')
    expect(textoDe(tela)).not.toContain('Nada foi apagado')
    expect(textoDe(tela)).not.toContain('Segunda versão inventada')
    expect(tem(tela, 'Editar')).toBe(false)
    expect(tem(tela, 'Apagar registro')).toBe(false)
    await conferirQueNadaFicou()

    vi.restoreAllMocks()
    falharAoLer()
    await tocarEm(tela, 'Desfazer')
    expect(await retrato()).toEqual(antes)
    expect(textoDe(tela)).not.toContain('Este registro não está no diário.')
    await tocarEm(tela, 'Tentar de novo')
    achar(tela, 'Text', 'Segunda versão inventada')
  })

  it('uma leitura que falha enquanto apaga também não diz que nada foi apagado', async () => {
    const tela = await abrir(await comHistorico())
    await tocarEm(tela, 'Editar')
    let falhar = () => {}
    vi.spyOn(repositorios.registros, 'porId').mockImplementationOnce(
      () => new Promise((_, recusar) => (falhar = () => recusar(new Error('ilegível')))),
    )
    await tocarEm(tela, 'Fechar')
    await tocarEm(tela, 'Apagar registro')
    await act(async () => falhar())
    achar(tela, 'Text', 'Registro apagado.')
    expect(textoDe(tela)).not.toContain('Nada foi apagado')
  })

  it('se Desfazer falhar, avisa e deixa tentar de novo', async () => {
    const id = await comHistorico()
    const antes = await retrato()
    const tela = await abrir(id)
    await tocarEm(tela, 'Apagar registro')
    vi.spyOn(repositorios.registros, 'devolver').mockRejectedValueOnce(new Error('cheio'))
    await tocarEm(tela, 'Desfazer')
    expect(textoDe(tela)).toContain('Não foi possível trazer o registro de volta.')
    await tocarEm(tela, 'Desfazer')
    expect(await retrato()).toEqual(antes)
  })
})

describe.each(['light', 'dark'] as const)('modo %s', (modo) => {
  it.each([false, true])('contraste AA e alvos de toque, pressionados: %s', async (pressed) => {
    sistema.modo = modo
    const { id } = await criar(respondida)
    await repositorios.registros.editar(id, { nota: 'Outra' })
    const conferir = (tela: TestInstance) => {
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
    const tela = await abrir(id)
    await tocarEm(tela, 'Ver a versão anterior')
    await tocarEm(tela, 'Editar')
    conferir(tela)
    await tocarEm(tela, 'Fechar')
    await tocarEm(tela, 'Apagar registro')
    conferir(tela)
  })
})
