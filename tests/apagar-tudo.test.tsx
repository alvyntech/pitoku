import { act, createElement, Fragment } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { TestInstance } from 'test-renderer'

import type { Connection } from '@/data/database/connection'
import { testConnection } from '@/data/database/test-connection'
import { migrate } from '@/data/database/migrate'
import { createBackup } from '@/data/backup/backup'
import { createRepositories } from '@/data/repositories'
import type { sistema as Sistema } from './apoio/react-native'
import { achar, renderizar, textoDe, tocar, todos } from './apoio/renderizar'

// O app inteiro, com a abertura e o apagamento de verdade, sobre um cofre e um disco de mentira. O que
// está neles sobrevive quando o app reabre. O SQLite é o do Node, sem cifra: aqui importa o que sobra.
const aparelho = vi.hoisted(() => ({
  Telas: (): React.ReactNode => null,
  cofre: new Map<string, string>(),
  /** Cada arquivo pelo caminho. O banco guarda a chave e os dados. */
  disco: new Map<string, unknown>(),
  abertas: 0,
  /** Caminhos que não deixam apagar, como em um erro do sistema. */
  presos: new Set<string>(),
  cofreFalha: false,
  discoCheio: false,
  /** Lê e apaga, mas não guarda uma chave nova. */
  cofreNaoGuarda: false,
  cofreNaoLe: false,
  bancoNaoAbre: false,
  /** O cofre só responde depois disto. */
  esperaDoCofre: Promise.resolve(),
  /** O arquivo do banco começa como um SQLite sem cifra. */
  semCifra: false,
}))
const escolherArquivo = vi.hoisted(() => vi.fn<() => Promise<Uint8Array | null>>())
const router = vi.hoisted(() => ({ navigate: vi.fn(), dismissTo: vi.fn() }))

const CASA = '/app'
const PASTA = `${CASA}/Documents/SQLite`
const BANCO = `${PASTA}/pitoku.db`
const APARENCIA = `${PASTA}/pitoku.appearance.json`
const MARCA = `${PASTA}/pitoku.erasing`
const CACHE = `${CASA}/Library/Caches`

vi.mock('@/features/backup/files', () => ({ pickFile: escolherArquivo }))
vi.mock('@/data/backup/memory', async () => {
  const { testConnection: conexaoDeTeste } = await import('@/data/database/test-connection')
  return { openMemory: async () => conexaoDeTeste() }
})
vi.mock('expo-crypto', async () => {
  const { randomBytes, randomUUID } = await import('node:crypto')
  return { randomUUID, getRandomBytesAsync: async (n: number) => new Uint8Array(randomBytes(n)) }
})
vi.mock('expo-secure-store', () => ({
  WHEN_UNLOCKED_THIS_DEVICE_ONLY: 0,
  getItemAsync: async (nome: string) => {
    await aparelho.esperaDoCofre
    if (aparelho.cofreNaoLe) throw new Error('cofre')
    return aparelho.cofre.get(nome) ?? null
  },
  setItemAsync: async (nome: string, valor: string) => {
    if (aparelho.cofreNaoGuarda) throw new Error('cofre')
    aparelho.cofre.set(nome, valor)
  },
  deleteItemAsync: async (nome: string) => {
    if (aparelho.cofreFalha) throw new Error('cofre')
    aparelho.cofre.delete(nome)
  },
}))
vi.mock('expo-sqlite', async () => {
  const { testConnection: conexaoDeTeste } = await import('@/data/database/test-connection')
  type Arquivo = { chave?: string; conexao: Connection }
  const caminho = (nome: string) => `/app/Documents/SQLite/${nome}`
  return {
    defaultDatabaseDirectory: '/app/Documents/SQLite',
    openDatabaseAsync: async (nome: string) => {
      if (nome === ':memory:') {
        return { getFirstAsync: async () => ({ cipher_version: '4' }), closeAsync: async () => {} }
      }
      const arquivo = (aparelho.disco.get(caminho(nome)) ?? {
        conexao: conexaoDeTeste(),
      }) as Arquivo
      aparelho.disco.set(caminho(nome), arquivo)
      aparelho.abertas++
      let fechada = false
      const conferir = () => {
        if (fechada) throw new Error('conexão fechada')
        return arquivo.conexao
      }
      return {
        execAsync: async (sql: string) => {
          if (!sql.startsWith('PRAGMA key')) return conferir().execAsync(sql)
          if (aparelho.bancoNaoAbre || (arquivo.chave ??= sql) !== sql)
            throw new Error('file is not a database')
        },
        runAsync: async (sql: string, valores: []) => conferir().runAsync(sql, valores),
        getFirstAsync: async (sql: string, valores: [] = []) =>
          conferir().getFirstAsync(sql, valores),
        getAllAsync: async (sql: string, valores: [] = []) => conferir().getAllAsync(sql, valores),
        closeAsync: async () => {
          conferir()
          fechada = true
          aparelho.abertas--
        },
      }
    },
    deleteDatabaseAsync: async (nome: string) => {
      if (aparelho.abertas > 0) throw new Error('banco aberto')
      if (aparelho.presos.has(caminho(nome))) throw new Error('preso')
      if (!aparelho.disco.delete(caminho(nome))) throw new Error('não existe')
    },
  }
})
vi.mock('expo-file-system', async () => {
  const { posix } = await import('node:path')
  class Item {
    readonly caminho: string
    constructor(...partes: (string | { caminho: string })[]) {
      const textos = partes.map((parte) =>
        typeof parte === 'string' ? parte.replace('file://', '') : parte.caminho,
      )
      this.caminho = posix.join(...textos)
    }
    get name() {
      return posix.basename(this.caminho)
    }
    delete() {
      const dentro = [...aparelho.disco.keys()].filter(
        (chave) => chave === this.caminho || chave.startsWith(`${this.caminho}/`),
      )
      if (dentro.length === 0) throw new Error('não existe')
      for (const chave of dentro) {
        if (aparelho.presos.has(chave)) throw new Error('preso')
        aparelho.disco.delete(chave)
      }
    }
  }
  class File extends Item {
    get exists() {
      return aparelho.disco.has(this.caminho)
    }
    create() {
      if (aparelho.discoCheio) throw new Error('disco cheio')
      aparelho.disco.set(this.caminho, '')
    }
    textSync() {
      const conteudo = aparelho.disco.get(this.caminho)
      if (typeof conteudo !== 'string') throw new Error('não existe')
      return conteudo
    }
    writeSync(conteudo: string) {
      aparelho.disco.set(this.caminho, conteudo)
    }
    open = () => ({
      readBytes: async () =>
        aparelho.semCifra
          ? new TextEncoder().encode('SQLite format 3\0')
          : new Uint8Array(16).fill(7),
      close: () => {},
    })
  }
  class Directory extends Item {
    get exists() {
      return this.nomes().length > 0
    }
    private nomes() {
      const prefixo = `${this.caminho}/`
      return [...aparelho.disco.keys()]
        .filter((chave) => chave.startsWith(prefixo))
        .map((chave) => chave.slice(prefixo.length))
    }
    list() {
      const pastas = this.nomes().filter((nome) => nome.includes('/'))
      return [...new Set(pastas.map((nome) => nome.split('/')[0]!))]
        .map((nome): File | Directory => new Directory(this, nome))
        .concat(
          this.nomes()
            .filter((nome) => !nome.includes('/'))
            .map((nome) => new File(this, nome)),
        )
    }
  }
  return {
    File,
    Directory,
    FileMode: { ReadOnly: 'r' },
    Paths: { cache: new Directory('/app/Library/Caches') },
  }
})
vi.mock('expo-status-bar', () => ({ StatusBar: () => null }))
vi.mock('expo-system-ui', () => ({ setBackgroundColorAsync: async () => undefined }))
vi.mock('expo-router', () => ({
  DefaultTheme: { colors: {} },
  Stack: Object.assign(() => createElement(aparelho.Telas), { Screen: () => null }),
  ThemeProvider: Fragment,
  useRouter: () => router,
}))

beforeEach(() => {
  vi.clearAllMocks()
  aparelho.cofre.clear()
  aparelho.disco.clear()
  aparelho.presos.clear()
  Object.assign(aparelho, {
    abertas: 0,
    cofreFalha: false,
    cofreNaoGuarda: false,
    cofreNaoLe: false,
    bancoNaoAbre: false,
    esperaDoCofre: Promise.resolve(),
    semCifra: false,
    discoCheio: false,
  })
})

let sistema: typeof Sistema

async function ate(app: TestInstance, texto: string) {
  for (let volta = 0; volta < 200 && !textoDe(app).includes(texto); volta++) {
    await act(async () => new Promise<void>((seguir) => setTimeout(seguir, 5)))
  }
  expect(textoDe(app)).toContain(texto)
}

/** Abre o app do zero, sem nada na memória, sobre o que estiver no aparelho. */
async function abrirApp(espera: string) {
  vi.resetModules()
  aparelho.abertas = 0
  ;({ sistema } = await import('./apoio/react-native'))
  const { default: Layout } = await import('../app/_layout')
  const { EraseAllScreen: TelaApagarTudo } = await import('@/features/erase/EraseAllScreen')
  aparelho.Telas = TelaApagarTudo
  const app = await renderizar(<Layout />)
  await ate(app, espera)
  return app
}

async function comecarDiario(app: TestInstance, apelido: string) {
  await act(async () =>
    (achar(app, 'TextInput', 'Apelido').props.onChangeText as (valor: string) => void)(apelido),
  )
  await tocar(app, 'Pressable', 'Escolher o ano escolar')
  await tocar(todos(app, 'Modal')[0]!, 'Pressable', '3º ano')
  await tocar(app, 'Pressable', 'Abrir diário')
  await ate(app, `O diário de ${apelido} sai deste aparelho`)
}

async function appComDiario() {
  const app = await abrirApp('Abrir diário')
  await comecarDiario(app, 'Léo')
  // O que o uso deixa pelo caminho: a cópia compartilhada, o PDF da reunião e o arquivo escolhido.
  for (const caminho of [
    `${CACHE}/copias/pitoku-2026-03-10.pitoku`,
    `${CACHE}/Print/resumo.pdf`,
    `${CASA}/tmp/app-Inbox/antiga.pitoku`,
    `${BANCO}-wal`,
  ]) {
    aparelho.disco.set(caminho, 'dados')
  }
  return app
}

const confirmar = async (app: TestInstance) => {
  await tocar(app, 'Pressable', 'Apagar tudo')
  const { botoes } = sistema.alertas.at(-1)!
  await act(async () => botoes.find(({ text }) => text === 'Apagar tudo')!.onPress!())
}

const caminhos = () => [...aparelho.disco.keys()].sort()
const chave = () => aparelho.cofre.get('pitoku.database-key')
const guardado = () => ({ caminhos: caminhos(), chave: chave() })

/** Só o banco novo, com uma chave que não é a de antes, e sem nenhum perfil. */
async function esperaAparelhoVazio(chaveAntiga: string | undefined) {
  expect(chaveAntiga).toBeDefined()
  expect(caminhos()).toEqual([BANCO])
  expect(chave()).not.toBe(chaveAntiga)
  const { conexao } = aparelho.disco.get(BANCO) as { conexao: Connection }
  expect(await conexao.getAllAsync('SELECT * FROM profile', [])).toEqual([])
}

it('explica, oferece a cópia antes e só apaga depois de dois toques', async () => {
  const app = await appComDiario()
  const antes = guardado()
  await tocar(app, 'Pressable', 'Guardar uma cópia')
  expect(router.navigate).toHaveBeenLastCalledWith('/guardar-copia')

  await tocar(app, 'Pressable', 'Apagar tudo')
  const [pergunta] = sistema.alertas
  expect(pergunta?.title).toBe('Apagar tudo agora?')
  expect(pergunta?.botoes).toMatchObject([
    { text: 'Manter o diário', style: 'cancel' },
    { text: 'Apagar tudo', style: 'destructive' },
  ])
  expect(pergunta?.botoes[0]?.onPress).toBeUndefined()
  expect(guardado()).toEqual(antes)
  expect(textoDe(app)).toContain('O diário de Léo')
})

it('em Ajustes, o toque só abre a tela', async () => {
  await appComDiario()
  const antes = guardado()
  const { SettingsScreen: TelaAjustes } = await import('@/features/settings/SettingsScreen')
  const { default: Layout } = await import('../app/_layout')
  aparelho.Telas = TelaAjustes
  const ajustes = await renderizar(<Layout />)
  await ate(ajustes, 'Ver como apagar tudo')
  await tocar(ajustes, 'Pressable', 'Ver como apagar tudo')
  expect(router.navigate).toHaveBeenLastCalledWith('/apagar-tudo')
  // Abrir o app de novo já tira o PDF que tinha sobrado, e só ele.
  const semOPdf = antes.caminhos.filter((caminho) => !caminho.endsWith('.pdf'))
  expect(guardado()).toEqual({ ...antes, caminhos: semOPdf })
})

it('apaga banco, chave e temporários, volta às boas-vindas e deixa começar de novo', async () => {
  const app = await appComDiario()
  const antiga = chave()
  await confirmar(app)
  await ate(app, 'Abrir diário')

  await esperaAparelhoVazio(antiga)
  expect(router.dismissTo).toHaveBeenCalledWith('/')
  expect(sistema.alertas.at(-1)?.title).toBe('Tudo foi apagado')

  await comecarDiario(app, 'Bia')
  const reaberto = await abrirApp('O diário de Bia')
  expect(textoDe(reaberto)).not.toContain('Léo')
})

it('se nem der para começar, diz que nada foi apagado e mantém o diário', async () => {
  const app = await appComDiario()
  const antes = guardado()
  aparelho.discoCheio = true
  await confirmar(app)
  await ate(app, 'Nada foi apagado.')
  expect(guardado()).toEqual(antes)
  expect(router.dismissTo).not.toHaveBeenCalled()
  await abrirApp('O diário de Léo')
})

it.each([
  ['o cofre falhar', () => (aparelho.cofreFalha = true)],
  ['o banco não sair', () => aparelho.presos.add(BANCO)],
  ['o -wal não sair', () => aparelho.presos.add(`${BANCO}-wal`)],
  ['um PDF não sair', () => aparelho.presos.add(`${CACHE}/Print/resumo.pdf`)],
])('se %s, avisa que falta e termina ao tentar de novo', async (_, estragar) => {
  const app = await appComDiario()
  const antiga = chave()
  estragar()
  await confirmar(app)
  await ate(app, 'Falta terminar de apagar')
  expect(textoDe(app)).not.toContain('Nada foi apagado')
  expect(caminhos()).toContain(MARCA)
  expect(sistema.alertas.at(-1)?.title).not.toBe('Tudo foi apagado')

  aparelho.cofreFalha = false
  aparelho.presos.clear()
  await tocar(app, 'Pressable', 'Tentar de novo')
  await ate(app, 'Abrir diário')
  await esperaAparelhoVazio(antiga)
  expect(sistema.alertas.at(-1)?.title).toBe('Tudo foi apagado')
})

it('leva junto a aparência escolhida, e o app volta a seguir o aparelho na hora', async () => {
  const app = await appComDiario()
  aparelho.disco.set(APARENCIA, JSON.stringify({ theme: 'dark', motion: 'reduced' }))
  const reaberto = await abrirApp('O diário de Léo')
  expect(sistema.modoFixado).toBe('dark')
  const antiga = chave()
  await confirmar(reaberto)
  await ate(reaberto, 'Abrir diário')
  await esperaAparelhoVazio(antiga)
  expect(sistema.modoFixado).toBe('auto')
  expect(textoDe(app)).toContain('a aparência escolhida em Ajustes')
})

it('se o app fechar no meio, também esquece a aparência ao terminar', async () => {
  const app = await appComDiario()
  aparelho.disco.set(APARENCIA, JSON.stringify({ theme: 'dark', motion: 'reduced' }))
  aparelho.presos.add(BANCO)
  aparelho.presos.add(APARENCIA)
  await confirmar(app)
  await ate(app, 'Falta terminar de apagar')
  expect(caminhos()).toContain(APARENCIA)

  aparelho.presos.clear()
  await abrirApp('Abrir diário')
  expect(caminhos()).toEqual([BANCO])
  expect(sistema.modoFixado).toBe('auto')
})

it('se o app fechar no meio, termina antes de abrir o próximo diário', async () => {
  const app = await appComDiario()
  const antiga = chave()
  aparelho.presos.add(BANCO)
  await confirmar(app)
  await ate(app, 'Falta terminar de apagar')
  // A chave já saiu, e o arquivo ficou. Sem a marca, o app diria que o diário está sem a chave.
  expect(chave()).toBeUndefined()

  aparelho.presos.clear()
  await abrirApp('Abrir diário')
  await esperaAparelhoVazio(antiga)
})

describe('se tudo foi apagado e o diário novo não abre', () => {
  const JA_APAGOU = 'Tudo foi apagado, como você pediu.'

  /** Continua dizendo o mesmo ao tentar de novo, e o diário novo começa quando der. */
  async function esperaComecarDepois(app: TestInstance, antiga: string | undefined) {
    expect(textoDe(app)).not.toContain('não apagou nada')
    await tocar(app, 'Pressable', 'Tentar de novo')
    await ate(app, 'Tentar de novo')
    expect(textoDe(app)).toContain(JA_APAGOU)

    aparelho.cofreNaoGuarda = false
    await tocar(app, 'Pressable', 'Tentar de novo')
    await ate(app, 'Abrir diário')
    await esperaAparelhoVazio(antiga)
  }

  it('na hora, a tela não diz que nada foi apagado', async () => {
    const app = await appComDiario()
    const antiga = chave()
    aparelho.cofreNaoGuarda = true
    await confirmar(app)
    await ate(app, JA_APAGOU)
    await esperaComecarDepois(app, antiga)
  })

  it('também quando o app reabre e termina de apagar', async () => {
    const app = await appComDiario()
    const antiga = chave()
    aparelho.presos.add(BANCO)
    await confirmar(app)
    await ate(app, 'Falta terminar de apagar')

    aparelho.presos.clear()
    aparelho.cofreNaoGuarda = true
    await esperaComecarDepois(await abrirApp(JA_APAGOU), antiga)
  })

  it('e, se o app reabrir depois de ter terminado, o texto continua verdadeiro', async () => {
    const app = await appComDiario()
    aparelho.cofreNaoGuarda = true
    await confirmar(app)
    await ate(app, JA_APAGOU)
    const reaberto = await abrirApp('Esta falha não apagou nada.')
    expect(textoDe(reaberto)).not.toContain('Nada foi apagado')
  })
})

it('uma falha sem pedido de apagar não diz que apagou', async () => {
  await appComDiario()
  aparelho.cofre.clear()
  const app = await abrirApp('O diário está aqui, mas sem a chave')
  expect(textoDe(app)).toContain('Esta falha não apagou nada.')
  expect(textoDe(app)).not.toContain('Tudo foi apagado')
})

describe('quando o diário não abre', () => {
  const SENHA = 'girafa azul no telhado'
  const SAIDAS = ['Trazer uma cópia', 'Começar de novo']
  const botoes = (app: TestInstance) => todos(app, 'Pressable').map(textoDe)
  type Arquivo = { chave?: string; conexao: Connection }
  const arquivo = () => aparelho.disco.get(BANCO) as Arquivo

  async function copiaDaBia() {
    const conexao = testConnection()
    await migrate(conexao)
    let id = 0
    const { profiles: perfis, entries: registros } = createRepositories(conexao, {
      newId: () => `bia-${++id}`,
      now: () => new Date(2026, 2, 10, 15),
    })
    const perfil = await perfis.create({ nickname: 'Bia', grade: 8, region: 'br' })
    await registros.create(perfil.id, { type: 'worked', date: '2026-03-09', note: 'A pausa.' })
    return createBackup(conexao, SENHA, new Date(2026, 2, 10, 15))
  }

  const FALHAS: [string, string, () => unknown][] = [
    ['sem a chave', 'mas sem a chave', () => aparelho.cofre.clear()],
    ['com o arquivo danificado', 'Não foi possível abrir', () => (arquivo().chave = 'outra')],
    ['com o arquivo sem cifra', 'está sem proteção', () => (aparelho.semCifra = true)],
    [
      'quando abre, mas o perfil não pode ser lido',
      'Não foi possível abrir',
      () => arquivo().conexao.execAsync('ALTER TABLE profile RENAME COLUMN nickname TO unreadable'),
    ],
  ]

  async function appQueNaoAbre([, titulo, estragar] = FALHAS[0]!) {
    await appComDiario()
    await estragar()
    return abrirApp(titulo)
  }

  /** Até a conferência, com tudo certo. Falta a primeira confirmação. */
  async function conferirCopia(app: TestInstance, senha = SENHA) {
    escolherArquivo.mockResolvedValue(await copiaDaBia())
    await tocar(app, 'Pressable', 'Trazer uma cópia')
    await tocar(app, 'Pressable', 'Escolher o arquivo')
    await ate(app, 'Senha da cópia')
    await act(async () =>
      (achar(app, 'TextInput', 'Senha da cópia').props.onChangeText as (v: string) => void)(senha),
    )
    await tocar(app, 'Pressable', 'Abrir a cópia')
  }

  /** O arquivo sem cifra continua legível até ser apagado. O que nasce depois já sai cifrado. */
  function arquivoNovoSaiCifrado() {
    const apagar = aparelho.disco.delete.bind(aparelho.disco)
    vi.spyOn(aparelho.disco, 'delete').mockImplementation((caminho) => {
      if (caminho === BANCO) aparelho.semCifra = false
      return apagar(caminho)
    })
  }

  /** O segundo toque, na pergunta do sistema. */
  const responder = async (texto: string) => {
    const { botoes: opcoes } = sistema.alertas.at(-1)!
    await act(async () => opcoes.find(({ text }) => text === texto)!.onPress!())
  }

  describe.each(FALHAS)('%s', (...falha) => {
    it('oferece as saídas, e nenhum toque antes da segunda confirmação apaga', async () => {
      const app = await appQueNaoAbre(falha)
      const antes = guardado()
      expect(botoes(app)).toEqual(['Tentar de novo', ...SAIDAS])

      await tocar(app, 'Pressable', 'Começar de novo')
      expect(textoDe(app)).toContain('ninguém consegue recuperar o que está nele')
      await tocar(app, 'Pressable', 'Apagar e começar de novo')
      expect(sistema.alertas.at(-1)?.botoes).toMatchObject([
        { text: 'Não apagar', style: 'cancel' },
        { text: 'Apagar e começar de novo', style: 'destructive' },
      ])
      expect(sistema.alertas.at(-1)?.botoes[0]?.onPress).toBeUndefined()
      expect(guardado()).toEqual(antes)
    })

    it('começar de novo apaga tudo e volta às boas-vindas', async () => {
      const app = await appQueNaoAbre(falha)
      const antigo = arquivo()
      await tocar(app, 'Pressable', 'Começar de novo')
      await tocar(app, 'Pressable', 'Apagar e começar de novo')
      arquivoNovoSaiCifrado()
      await responder('Apagar e começar de novo')
      await ate(app, 'Abrir diário')
      expect(caminhos()).toEqual([BANCO])
      expect(arquivo()).not.toBe(antigo)
      expect(sistema.alertas.at(-1)?.title).toBe('Tudo foi apagado')
      vi.restoreAllMocks()

      await comecarDiario(app, 'Caio')
      await abrirApp('O diário de Caio')
    })
  })

  it.each(FALHAS)('%s, traz a cópia e volta a usar o app', async (...falha) => {
    const app = await appQueNaoAbre(falha)
    const antes = guardado()
    await conferirCopia(app)
    await ate(app, 'Diário de Bia, com 1 registro')
    expect(textoDe(app)).toContain('Um diário que o app não consegue abrir.')
    expect(textoDe(app)).toContain('o que só estava nele se perde')
    await tocar(app, 'Pressable', 'Trocar pelo diário da cópia')
    expect(guardado()).toEqual(antes)

    arquivoNovoSaiCifrado()
    await responder('Apagar e trocar')
    await ate(app, 'O diário de Bia sai deste aparelho')
    vi.restoreAllMocks()
    expect(sistema.alertas.at(-1)?.title).toBe('Diário restaurado')
    expect(caminhos()).toEqual([BANCO])
    const reaberto = await abrirApp('O diário de Bia')
    expect(textoDe(reaberto)).not.toContain('Léo')
  })

  it('senha errada, arquivo cortado ou desistir não mudam o que está no aparelho', async () => {
    const app = await appQueNaoAbre()
    const antes = guardado()
    await conferirCopia(app, 'senha que não é a dela')
    await ate(app, 'A senha não abriu esta cópia.')
    expect(guardado()).toEqual(antes)

    await tocar(app, 'Pressable', 'Escolher outro arquivo')
    escolherArquivo.mockResolvedValue((await copiaDaBia()).slice(0, -20))
    await tocar(app, 'Pressable', 'Escolher o arquivo')
    await ate(app, 'Falta uma parte deste arquivo.')
    escolherArquivo.mockResolvedValue(null)
    await tocar(app, 'Pressable', 'Escolher o arquivo')
    await tocar(app, 'Pressable', 'Fechar')
    expect(botoes(app)).toEqual(['Tentar de novo', ...SAIDAS])
    expect(guardado()).toEqual(antes)

    await conferirCopia(app)
    await ate(app, 'Diário de Bia')
    await tocar(app, 'Pressable', 'Trocar pelo diário da cópia')
    expect(sistema.alertas.at(-1)?.botoes[0]).toEqual({ text: 'Não trocar', style: 'cancel' })
    await tocar(app, 'Pressable', 'Escolher outro arquivo')
    await tocar(app, 'Pressable', 'Fechar')
    expect(guardado()).toEqual(antes)
  })

  it.each([
    ['o cofre não responde', 'ler a chave do diário', () => (aparelho.cofreNaoLe = true)],
    [
      'o diário é de uma versão mais nova',
      'precisa da versão mais nova',
      () => arquivo().conexao.execAsync('PRAGMA user_version = 999'),
    ],
    [
      'o diário abre, mas uma migração falha',
      'instale a versão mais recente',
      () => arquivo().conexao.execAsync('PRAGMA user_version = 1'),
    ],
  ])('se %s, não oferece apagar', async (...falha) => {
    const app = await appQueNaoAbre(falha as (typeof FALHAS)[number])
    expect(botoes(app)).toEqual(['Tentar de novo'])
  })

  describe('se a falha era passageira, confere de novo e não apaga', () => {
    it.each([
      ['começar de novo', async () => undefined, 'Começar de novo'],
      ['trazer a cópia', conferirCopia, 'Trazer uma cópia'],
    ])('ao %s', async (_, conferir, saida) => {
      await appComDiario()
      const certa = arquivo().chave
      const antes = guardado().chave
      arquivo().chave = 'outra'
      const naoAbre = await abrirApp('Não foi possível abrir')
      if (saida === 'Começar de novo') {
        await tocar(naoAbre, 'Pressable', saida)
        await tocar(naoAbre, 'Pressable', 'Apagar e começar de novo')
      } else {
        await conferir(naoAbre)
        await ate(naoAbre, 'Diário de Bia')
        await tocar(naoAbre, 'Pressable', 'Trocar pelo diário da cópia')
      }
      arquivo().chave = certa
      await responder(saida === 'Começar de novo' ? 'Apagar e começar de novo' : 'Apagar e trocar')
      await ate(naoAbre, 'O diário de Léo')
      expect(sistema.alertas.at(-1)?.title).toBe('O diário abriu')
      expect(chave()).toBe(antes)
      expect(caminhos()).not.toContain(MARCA)
    })

    it('também quando só o perfil não podia ser lido', async () => {
      const app = await appQueNaoAbre(FALHAS[3])
      await tocar(app, 'Pressable', 'Começar de novo')
      await tocar(app, 'Pressable', 'Apagar e começar de novo')
      await arquivo().conexao.execAsync('ALTER TABLE profile RENAME COLUMN unreadable TO nickname')
      await responder('Apagar e começar de novo')
      await ate(app, 'O diário de Léo')
      expect(caminhos()).not.toContain(MARCA)
    })

    it('se agora é o cofre que não responde, também não apaga', async () => {
      const app = await appQueNaoAbre()
      const antes = guardado()
      await tocar(app, 'Pressable', 'Começar de novo')
      await tocar(app, 'Pressable', 'Apagar e começar de novo')
      aparelho.cofreNaoLe = true
      await responder('Apagar e começar de novo')
      await ate(app, 'Não foi possível ler a chave do diário')
      expect(botoes(app)).toEqual(['Tentar de novo'])
      expect(guardado()).toEqual(antes)

      aparelho.cofreNaoLe = false
      await tocar(app, 'Pressable', 'Tentar de novo')
      await ate(app, 'mas sem a chave')
      expect(todos(app, 'Modal')).toEqual([])
    })
  })

  it('se nem der para começar, avisa e não apaga', async () => {
    const app = await appQueNaoAbre()
    const antes = guardado()
    aparelho.discoCheio = true
    await tocar(app, 'Pressable', 'Começar de novo')
    await tocar(app, 'Pressable', 'Apagar e começar de novo')
    await responder('Apagar e começar de novo')
    await ate(app, 'Nada foi apagado. Tente de novo.')
    expect(guardado()).toEqual(antes)
    await tocar(app, 'Pressable', 'Fechar')

    await conferirCopia(app)
    await ate(app, 'Diário de Bia')
    await tocar(app, 'Pressable', 'Trocar pelo diário da cópia')
    await responder('Apagar e trocar')
    await ate(app, 'Não foi possível trazer a cópia agora.')
    expect(guardado()).toEqual(antes)
  })

  it('dois toques na mesma pergunta valem por um', async () => {
    const app = await appQueNaoAbre()
    await conferirCopia(app)
    await ate(app, 'Diário de Bia')
    await tocar(app, 'Pressable', 'Trocar pelo diário da cópia')
    const trocar = sistema.alertas.at(-1)!.botoes[1]!.onPress!
    await act(async () => {
      trocar()
      trocar()
    })
    await ate(app, 'O diário de Bia')
    // Sem a trava, o segundo pedido ainda diria que tudo foi apagado.
    expect(sistema.alertas.map(({ title: titulo }) => titulo)).toEqual([
      'Trocar o diário?',
      'Diário restaurado',
    ])
    await abrirApp('O diário de Bia')
  })

  describe('uma segunda pergunta, respondida só depois', () => {
    const titulos = () => sistema.alertas.map(({ title: titulo }) => titulo)

    it.each([FALHAS[0]!, FALHAS[3]!])(
      '%s, não apaga o diário novo nem diz que o antigo abriu',
      async (...falha) => {
        const app = await appQueNaoAbre(falha)
        await tocar(app, 'Pressable', 'Começar de novo')
        await tocar(app, 'Pressable', 'Apagar e começar de novo')
        await tocar(app, 'Pressable', 'Apagar e começar de novo')
        const segunda = sistema.alertas[1]!.botoes[1]!.onPress!
        await responder('Apagar e começar de novo')
        await ate(app, 'Abrir diário')
        await comecarDiario(app, 'Caio')
        const antes = { ...guardado(), avisos: titulos() }

        await act(async () => segunda())
        await act(async () => new Promise<void>((seguir) => setTimeout(seguir, 50)))
        expect({ ...guardado(), avisos: titulos() }).toEqual(antes)
        await abrirApp('O diário de Caio')
      },
    )

    it('em Apagar tudo, também não', async () => {
      const app = await appComDiario()
      await tocar(app, 'Pressable', 'Apagar tudo')
      await tocar(app, 'Pressable', 'Apagar tudo')
      const segunda = sistema.alertas[0]!.botoes[1]!.onPress!
      await responder('Apagar tudo')
      await ate(app, 'Abrir diário')
      await comecarDiario(app, 'Caio')
      const antes = guardado()
      await act(async () => segunda())
      await act(async () => new Promise<void>((seguir) => setTimeout(seguir, 50)))
      expect(guardado()).toEqual(antes)
      await abrirApp('O diário de Caio')
    })
  })

  it('a folha não fecha enquanto o app trabalha, para a mensagem de erro não se perder', async () => {
    const app = await appQueNaoAbre()
    await tocar(app, 'Pressable', 'Começar de novo')
    await tocar(app, 'Pressable', 'Apagar e começar de novo')
    aparelho.discoCheio = true
    const { botoes: opcoes } = sistema.alertas.at(-1)!
    let responderAoCofre = () => {}
    aparelho.esperaDoCofre = new Promise((seguir) => (responderAoCofre = seguir))
    await act(async () => opcoes[1]!.onPress!())
    await tocar(app, 'Pressable', 'Fechar')
    expect(todos(app, 'Modal')).toHaveLength(1)

    responderAoCofre()
    await ate(app, 'Nada foi apagado. Tente de novo.')
    await tocar(app, 'Pressable', 'Fechar')
    expect(todos(app, 'Modal')).toEqual([])
  })

  it('se tudo já saiu e o diário novo não abre, não oferece apagar de novo', async () => {
    const app = await appQueNaoAbre()
    await tocar(app, 'Pressable', 'Começar de novo')
    await tocar(app, 'Pressable', 'Apagar e começar de novo')
    aparelho.bancoNaoAbre = true
    await responder('Apagar e começar de novo')
    await ate(app, 'Tudo foi apagado, como você pediu.')
    expect(textoDe(app)).toContain('Não foi possível abrir o diário')
    expect(botoes(app)).toEqual(['Tentar de novo'])

    aparelho.bancoNaoAbre = false
    await tocar(app, 'Pressable', 'Tentar de novo')
    await ate(app, 'Abrir diário')
  })

  describe('se for interrompido depois de confirmar a troca', () => {
    async function trocaQueNaoTermina(estragar: () => unknown, espera: string) {
      const app = await appQueNaoAbre()
      await conferirCopia(app)
      await ate(app, 'Diário de Bia')
      await tocar(app, 'Pressable', 'Trocar pelo diário da cópia')
      estragar()
      await responder('Apagar e trocar')
      await ate(app, espera)
      return app
    }

    it.each([
      ['o arquivo antigo não sai', () => aparelho.presos.add(BANCO), 'Falta terminar de apagar'],
      ['o cofre não guarda', () => (aparelho.cofreNaoGuarda = true), 'Tudo foi apagado, como'],
    ])('%s: a cópia entra ao tentar de novo', async (_, estragar, espera) => {
      const app = await trocaQueNaoTermina(estragar, espera)
      expect(textoDe(app)).toContain('A cópia que você escolheu está pronta para entrar.')
      expect(botoes(app)).toEqual(['Tentar de novo'])
      aparelho.presos.clear()
      aparelho.cofreNaoGuarda = false
      await tocar(app, 'Pressable', 'Tentar de novo')
      await ate(app, 'O diário de Bia')
      expect(sistema.alertas.at(-1)?.title).toBe('Diário restaurado')
    })

    it('se o app fechar, termina de apagar e abre nas boas-vindas, que trazem a cópia', async () => {
      await trocaQueNaoTermina(() => aparelho.presos.add(BANCO), 'Falta terminar de apagar')
      aparelho.presos.clear()
      const app = await abrirApp('Abrir diário')
      expect(caminhos()).toEqual([BANCO])
      expect(botoes(app)).toContain('Já tenho uma cópia')
    })

    it('se a cópia não entrar, diz isso, e as boas-vindas deixam tentar de novo', async () => {
      const app = await appQueNaoAbre()
      await conferirCopia(app)
      await ate(app, 'Diário de Bia')
      await tocar(app, 'Pressable', 'Trocar pelo diário da cópia')
      // O disco enche na hora de gravar o perfil da cópia no diário novo.
      const guardar = aparelho.disco.set.bind(aparelho.disco)
      vi.spyOn(aparelho.disco, 'set').mockImplementation((caminho, valor) => {
        const novo = valor as Arquivo
        if (caminho === BANCO && novo.conexao) {
          const { runAsync } = novo.conexao
          novo.conexao.runAsync = async (sql, valores) => {
            if (sql.startsWith('INSERT INTO profile')) throw new Error('disco cheio')
            return runAsync.call(novo.conexao, sql, valores)
          }
        }
        return guardar(caminho, valor)
      })
      await responder('Apagar e trocar')
      await ate(app, 'Já tenho uma cópia')
      vi.restoreAllMocks()
      expect(sistema.alertas.at(-1)?.title).toBe('A cópia não entrou')
      expect(await arquivo().conexao.getAllAsync('SELECT * FROM entry', [])).toEqual([])
    })
  })
})

it('um arquivo do sistema que não sai do cache não impede de terminar', async () => {
  const app = await appComDiario()
  const doSistema = `${CACHE}/Snapshots/tela.ktx`
  aparelho.disco.set(doSistema, 'sistema')
  aparelho.presos.add(doSistema)
  await confirmar(app)
  await ate(app, 'Abrir diário')
  expect(caminhos()).toEqual([BANCO, doSistema])
})
