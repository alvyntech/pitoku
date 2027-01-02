import { act, createElement, Fragment } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { TestInstance } from 'test-renderer'

import Layout from '../app/_layout'
import type { Connection } from '@/data/database/connection'
import { testConnection } from '@/data/database/test-connection'
import { migrate } from '@/data/database/migrate'
import { createBackup } from '@/data/backup/backup'
import { summarizeDiary } from '@/data/backup/diary'
import { createRepositories } from '@/data/repositories'
import { TelaAjustes } from '@/features/settings/SettingsScreen'
import { TelaGuardarCopia } from '@/features/backup/SaveBackupScreen'
import { TelaTrazerCopia } from '@/features/backup/RestoreBackupScreen'
import { usePerfil } from '@/features/profile/ProfileGate'
import { Platform, sistema } from './apoio/react-native'
import { achar, renderizar, textoDe, tocar, todos } from './apoio/renderizar'

// O app inteiro sobre um SQLite e uma cifra de verdade. Só a navegação e os arquivos são de mentira.
const aparelho = vi.hoisted(() => ({
  banco: undefined as unknown,
  Telas: (): React.ReactNode => null,
  temTextoNaoGuardado: false,
}))
const arquivos = vi.hoisted(() => ({
  escolherArquivo: vi.fn(),
  compartilhar: vi.fn(),
  salvarEmPasta: vi.fn(),
}))
const router = vi.hoisted(() => ({ navigate: vi.fn(), dismissTo: vi.fn() }))
vi.mock('@/features/backup/files', () => arquivos)
vi.mock('@/data/backup/memory', () => ({ openMemory: async () => testConnection() }))
vi.mock('expo-crypto', () => ({ randomUUID: () => 'id' }))
vi.mock('@/data/database/database', () => ({
  openDatabase: async () => ({ type: 'open', database: aparelho.banco }),
}))
vi.mock('expo-status-bar', () => ({ StatusBar: () => null }))
vi.mock('expo-system-ui', () => ({ setBackgroundColorAsync: async () => undefined }))
vi.mock('expo-router', () => ({
  DefaultTheme: { colors: {} },
  Stack: Object.assign(() => createElement(aparelho.Telas), { Screen: () => null }),
  ThemeProvider: Fragment,
  useRouter: () => router,
  usePreventRemove: (impedir: boolean) => {
    aparelho.temTextoNaoGuardado = impedir
    return () => {}
  },
}))

const SENHA = 'girafa azul no telhado'
// Na hora do aparelho: a tela mostra o dia de lá, e em UTC ele mudaria com o fuso.
const AGORA = new Date(2026, 2, 10, 15)

async function diario(apelido?: string): Promise<Connection> {
  const conexao = testConnection()
  await migrate(conexao)
  if (!apelido) return conexao
  const { profiles: perfis, entries: registros } = createRepositories(conexao, {
    newId: () => `${apelido}-${Math.random()}`,
    now: () => AGORA,
  })
  const { id } = await perfis.create({ nickname: apelido, grade: 8, region: 'br' })
  await registros.create(id, { type: 'full_day', date: '2026-03-09' })
  return conexao
}
const copiaDe = async (apelido: string) => createBackup(await diario(apelido), SENHA, AGORA)

let conexao: Connection

function Perfil() {
  return createElement('Perfil', { apelido: usePerfil().nickname })
}

beforeEach(async () => {
  vi.clearAllMocks()
  conexao = await diario('Bia')
  aparelho.banco = conexao
  Platform.OS = 'ios'
  sistema.alertas = []
})

/** O banco e a cifra respondem em outra volta do laço de eventos. */
async function ate(app: TestInstance, texto: string) {
  for (let volta = 0; volta < 300 && !textoDe(app).includes(texto); volta++) {
    await act(async () => new Promise<void>((seguir) => setTimeout(seguir, 10)))
  }
  expect(textoDe(app)).toContain(texto)
}

async function abrirApp(Tela: () => React.ReactNode, texto: string) {
  aparelho.Telas = Tela
  const app = await renderizar(<Layout />)
  await ate(app, texto)
  return app
}

const escrever = (app: TestInstance, rotulo: string, texto: string) =>
  act(async () =>
    (achar(app, 'TextInput', rotulo).props.onChangeText as (valor: string) => void)(texto),
  )

const apelidoGuardado = async () => (await summarizeDiary(conexao))?.nickname

it('Ajustes leva a guardar e a trazer uma cópia', async () => {
  const app = await abrirApp(TelaAjustes, 'Cópia do diário')
  await tocar(app, 'Pressable', 'Guardar uma cópia')
  expect(router.navigate).toHaveBeenLastCalledWith('/guardar-copia')
  await tocar(app, 'Pressable', 'Trazer uma cópia')
  expect(router.navigate).toHaveBeenLastCalledWith('/trazer-copia')
})

describe('guardar uma cópia', () => {
  const criar = async (app: TestInstance, senha: string, repetida = senha) => {
    await escrever(app, 'Crie uma senha para a cópia', senha)
    await escrever(app, 'Escreva a senha de novo', repetida)
    await tocar(app, 'Pressable', 'Criar a cópia')
  }

  it('avisa, antes de criar, que a senha não pode ser recuperada', async () => {
    const app = await abrirApp(TelaGuardarCopia, 'Criar a cópia')
    expect(textoDe(app)).toContain('A senha não pode ser recuperada, nem por nós.')
    expect(textoDe(app)).toContain('Guarde o arquivo fora deste aparelho.')
  })

  it('não cria com senha curta ou diferente', async () => {
    const app = await abrirApp(TelaGuardarCopia, 'Criar a cópia')
    await criar(app, 'girafa')
    expect(textoDe(app)).toContain('Use pelo menos 10 caracteres.')
    await criar(app, SENHA, 'girafa azul')
    expect(textoDe(app)).toContain('As duas senhas estão diferentes.')
    expect(textoDe(app)).not.toContain('A cópia está pronta')
  })

  it('esconde a senha até a pessoa pedir para ver, e pergunta antes de sair com ela escrita', async () => {
    const app = await abrirApp(TelaGuardarCopia, 'Criar a cópia')
    const escondidas = () =>
      todos(app, 'TextInput').map(({ props }) => props.secureTextEntry as boolean)
    expect(escondidas()).toEqual([true, true])
    await tocar(app, 'Pressable', 'Mostrar a senha')
    expect(escondidas()).toEqual([false, false])
    expect(aparelho.temTextoNaoGuardado).toBe(false)
    await escrever(app, 'Crie uma senha para a cópia', 'g')
    expect(aparelho.temTextoNaoGuardado).toBe(true)
  })

  it('no iPhone, entrega a cópia pela folha de compartilhamento', async () => {
    const app = await abrirApp(TelaGuardarCopia, 'Criar a cópia')
    await criar(app, SENHA)
    await ate(app, 'A cópia está pronta')
    expect(textoDe(app)).not.toContain('Salvar em uma pasta')
    await tocar(app, 'Pressable', 'Compartilhar ou salvar')

    const [bytes, nome] = arquivos.compartilhar.mock.calls[0] as [Uint8Array, string]
    expect(nome).toMatch(/^pitoku-\d{4}-\d\d-\d\d\.pitoku$/)
    expect(Buffer.from(bytes).includes('Bia')).toBe(false)
    expect(aparelho.temTextoNaoGuardado).toBe(false)
  })

  it('no Android, também salva em uma pasta, avisa se falhar e deixa tentar de novo', async () => {
    Platform.OS = 'android'
    const app = await abrirApp(TelaGuardarCopia, 'Criar a cópia')
    await criar(app, SENHA)
    await ate(app, 'A cópia está pronta')

    arquivos.salvarEmPasta.mockRejectedValueOnce(new Error('sem espaço'))
    await tocar(app, 'Pressable', 'Salvar em uma pasta')
    await ate(app, 'Não foi possível guardar o arquivo aí.')

    arquivos.salvarEmPasta.mockResolvedValueOnce(false)
    await tocar(app, 'Pressable', 'Salvar em uma pasta')
    await ate(app, 'A cópia está pronta')

    arquivos.salvarEmPasta.mockResolvedValueOnce(true)
    await tocar(app, 'Pressable', 'Salvar em uma pasta')
    await ate(app, 'A cópia está na pasta escolhida')
    expect(textoDe(app)).not.toContain('a cópia se perde')
  })

  it('depois de salvar, desistir de outra pasta ou compartilhar não esconde que está salva', async () => {
    Platform.OS = 'android'
    const app = await abrirApp(TelaGuardarCopia, 'Criar a cópia')
    await criar(app, SENHA)
    await ate(app, 'a cópia se perde')
    arquivos.salvarEmPasta.mockResolvedValueOnce(true)
    await tocar(app, 'Pressable', 'Salvar em uma pasta')
    await ate(app, 'A cópia está na pasta escolhida')

    arquivos.salvarEmPasta.mockResolvedValueOnce(false)
    await tocar(app, 'Pressable', 'Salvar em uma pasta')
    await tocar(app, 'Pressable', 'Compartilhar')
    expect(arquivos.compartilhar).toHaveBeenCalledOnce()
    expect(textoDe(app)).toContain('A cópia está na pasta escolhida')
    expect(textoDe(app)).not.toContain('a cópia se perde')
  })
})

describe('trazer uma cópia', () => {
  const comCopia = async (arquivo: Uint8Array) => {
    arquivos.escolherArquivo.mockResolvedValueOnce(arquivo)
    const app = await abrirApp(
      () => (
        <>
          <Perfil />
          <TelaTrazerCopia />
        </>
      ),
      'Escolher o arquivo',
    )
    await tocar(app, 'Pressable', 'Escolher o arquivo')
    return app
  }
  const abrir = async (app: TestInstance, senha: string) => {
    await escrever(app, 'Senha da cópia', senha)
    await tocar(app, 'Pressable', 'Abrir a cópia')
  }

  it('mostra os dois diários, pergunta de novo e só então troca', async () => {
    const app = await comCopia(await copiaDe('Léo'))
    await abrir(app, SENHA)
    await ate(app, 'Confira a cópia')
    expect(textoDe(app)).toContain('Diário de Léo, com 1 registro, 0 metas e 0 apoios.')
    expect(textoDe(app)).toContain('Data da cópia: terça-feira, 10 de março')
    expect(textoDe(app)).toContain('Diário de Bia, com 1 registro')
    expect(await apelidoGuardado()).toBe('Bia')

    await tocar(app, 'Pressable', 'Trocar pelo diário da cópia')
    expect(sistema.alertas).toMatchObject([{ titulo: 'Trocar o diário?' }])
    expect(await apelidoGuardado()).toBe('Bia')

    await act(async () => sistema.alertas[0]!.botoes[1]!.onPress!())
    // A tela volta ao começo e o resto do app passa a mostrar o diário novo, sem reabrir.
    await ate(app, 'Escolher o arquivo')
    expect(await apelidoGuardado()).toBe('Léo')
    expect(todos(app, 'Perfil')[0]?.props.apelido).toBe('Léo')
    expect(router.dismissTo).toHaveBeenCalledWith('/')
    expect(sistema.alertas[1]?.titulo).toBe('Diário restaurado')
  })

  it('manter o diário atual não troca nada', async () => {
    const app = await comCopia(await copiaDe('Léo'))
    await abrir(app, SENHA)
    await ate(app, 'Confira a cópia')
    await tocar(app, 'Pressable', 'Manter o diário atual')
    expect(textoDe(app)).toContain('Escolher o arquivo')
    expect(await apelidoGuardado()).toBe('Bia')
  })

  it('com a senha errada, avisa, não muda nada e deixa tentar de novo', async () => {
    const app = await comCopia(await copiaDe('Léo'))
    await abrir(app, 'outra senha qualquer')
    await ate(app, 'A senha não abriu esta cópia.')
    expect(await apelidoGuardado()).toBe('Bia')
    await abrir(app, SENHA)
    await ate(app, 'Confira a cópia')
  })

  it('um arquivo cortado é recusado antes de pedir a senha', async () => {
    const app = await comCopia((await copiaDe('Léo')).slice(0, 100))
    await ate(app, 'Falta uma parte deste arquivo.')
    expect(todos(app, 'TextInput')).toEqual([])
  })

  it('se a troca falhar, avisa e mantém o diário', async () => {
    const app = await comCopia(await copiaDe('Léo'))
    await abrir(app, SENHA)
    await ate(app, 'Confira a cópia')
    await conexao.execAsync(
      "CREATE TRIGGER failure BEFORE INSERT ON profile BEGIN SELECT RAISE(ABORT, 'disco cheio'); END",
    )
    await tocar(app, 'Pressable', 'Trocar pelo diário da cópia')
    await act(async () => sistema.alertas[0]!.botoes[1]!.onPress!())
    await ate(app, 'Não foi possível trazer a cópia agora.')
    expect(await apelidoGuardado()).toBe('Bia')
    expect(router.dismissTo).not.toHaveBeenCalled()
  })
})

it('em um aparelho novo, traz a cópia pelas boas-vindas, sem criar um diário antes', async () => {
  conexao = await diario()
  aparelho.banco = conexao
  arquivos.escolherArquivo.mockResolvedValueOnce(await copiaDe('Léo'))
  const app = await abrirApp(Perfil, 'Já tenho uma cópia')
  await tocar(app, 'Pressable', 'Já tenho uma cópia')
  await tocar(app, 'Pressable', 'Escolher o arquivo')
  await escrever(app, 'Senha da cópia', SENHA)
  await tocar(app, 'Pressable', 'Abrir a cópia')
  await ate(app, 'Confira a cópia')
  expect(textoDe(app)).not.toContain('Neste aparelho')
  await tocar(app, 'Pressable', 'Usar este diário')

  for (let volta = 0; volta < 300 && todos(app, 'Perfil').length === 0; volta++) {
    await act(async () => new Promise<void>((seguir) => setTimeout(seguir, 10)))
  }
  expect(todos(app, 'Perfil')[0]?.props.apelido).toBe('Léo')
  expect(await apelidoGuardado()).toBe('Léo')
})
