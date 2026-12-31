import { act, createElement, Fragment } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { TestInstance } from 'test-renderer'

import type { Conexao } from '@/data/banco/conexao'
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
}))
const router = vi.hoisted(() => ({ navigate: vi.fn(), dismissTo: vi.fn() }))

const CASA = '/app'
const PASTA = `${CASA}/Documents/SQLite`
const BANCO = `${PASTA}/pitoku.db`
const APARENCIA = `${PASTA}/pitoku.aparencia.json`
const MARCA = `${PASTA}/pitoku.apagando`
const CACHE = `${CASA}/Library/Caches`

vi.mock('expo-crypto', async () => {
  const { randomBytes, randomUUID } = await import('node:crypto')
  return { randomUUID, getRandomBytesAsync: async (n: number) => new Uint8Array(randomBytes(n)) }
})
vi.mock('expo-secure-store', () => ({
  WHEN_UNLOCKED_THIS_DEVICE_ONLY: 0,
  getItemAsync: async (nome: string) => aparelho.cofre.get(nome) ?? null,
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
  const { conexaoDeTeste } = await import('@/data/banco/conexao-de-teste')
  type Arquivo = { chave?: string; conexao: Conexao }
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
          if ((arquivo.chave ??= sql) !== sql) throw new Error('file is not a database')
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
    open = () => ({ readBytes: async () => new Uint8Array(16).fill(7), close: () => {} })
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
  const { TelaApagarTudo } = await import('@/features/apagar/TelaApagarTudo')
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
const chave = () => aparelho.cofre.get('pitoku.chave-do-banco')
const guardado = () => ({ caminhos: caminhos(), chave: chave() })

/** Só o banco novo, com uma chave que não é a de antes, e sem nenhum perfil. */
async function esperaAparelhoVazio(chaveAntiga: string | undefined) {
  expect(chaveAntiga).toBeDefined()
  expect(caminhos()).toEqual([BANCO])
  expect(chave()).not.toBe(chaveAntiga)
  const { conexao } = aparelho.disco.get(BANCO) as { conexao: Conexao }
  expect(await conexao.getAllAsync('SELECT * FROM perfil', [])).toEqual([])
}

it('explica, oferece a cópia antes e só apaga depois de dois toques', async () => {
  const app = await appComDiario()
  const antes = guardado()
  await tocar(app, 'Pressable', 'Guardar uma cópia')
  expect(router.navigate).toHaveBeenLastCalledWith('/guardar-copia')

  await tocar(app, 'Pressable', 'Apagar tudo')
  const [pergunta] = sistema.alertas
  expect(pergunta?.titulo).toBe('Apagar tudo agora?')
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
  const { TelaAjustes } = await import('@/features/ajustes/TelaAjustes')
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
  expect(sistema.alertas.at(-1)?.titulo).toBe('Tudo foi apagado')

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
  expect(sistema.alertas.at(-1)?.titulo).not.toBe('Tudo foi apagado')

  aparelho.cofreFalha = false
  aparelho.presos.clear()
  await tocar(app, 'Pressable', 'Tentar de novo')
  await ate(app, 'Abrir diário')
  await esperaAparelhoVazio(antiga)
  expect(sistema.alertas.at(-1)?.titulo).toBe('Tudo foi apagado')
})

it('leva junto a aparência escolhida, e o app volta a seguir o aparelho na hora', async () => {
  const app = await appComDiario()
  aparelho.disco.set(APARENCIA, JSON.stringify({ tema: 'escuro', movimento: 'reduzido' }))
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
  aparelho.disco.set(APARENCIA, JSON.stringify({ tema: 'escuro', movimento: 'reduzido' }))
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
  // A cópia é citada, mas a tela só tem o botão que existe.
  expect(textoDe(app)).toContain('Se você guardou uma cópia')
  expect(todos(app, 'Pressable').map(textoDe)).toEqual(['Tentar de novo'])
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
