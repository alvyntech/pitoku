import { act, createElement, Fragment } from 'react'
import { beforeEach, expect, it, vi } from 'vitest'
import type { TestInstance } from 'test-renderer'

import Layout from '../app/_layout'
import type { Conexao } from '@/data/banco/conexao'
import { conexaoDeTeste } from '@/data/banco/conexao-de-teste'
import { migrar } from '@/data/banco/migrar'
import { usePerfil } from '@/features/perfil/PortaDoPerfil'
import { sistema } from './apoio/react-native'
import { achar, renderizar, textoDe, tocar, todos } from './apoio/renderizar'

// O app inteiro sobre um SQLite de verdade. Só a abertura cifrada e a navegação são de mentira.
const aparelho = vi.hoisted(() => ({
  banco: undefined as unknown,
  Telas: (): React.ReactNode => null,
}))
let ultimoId = 0
vi.mock('@/features/copia/arquivos', () => ({}))
vi.mock('@/data/copia/memoria', () => ({}))
vi.mock('expo-crypto', () => ({ randomUUID: () => `id-${++ultimoId}` }))
vi.mock('@/data/banco/banco', () => ({
  abrirBanco: async () => ({ tipo: 'aberto', banco: aparelho.banco }),
}))
vi.mock('expo-status-bar', () => ({ StatusBar: () => null }))
vi.mock('expo-system-ui', () => ({ setBackgroundColorAsync: async () => undefined }))
vi.mock('expo-router', () => ({
  DefaultTheme: { colors: {} },
  Stack: Object.assign(() => createElement(aparelho.Telas), { Screen: () => null }),
  ThemeProvider: Fragment,
}))

let conexao: Conexao

function Hoje() {
  const { apelido, anoEscolar } = usePerfil()
  return createElement('Hoje', { apelido, anoEscolar })
}

beforeEach(async () => {
  conexao = conexaoDeTeste()
  await migrar(conexao)
  aparelho.banco = conexao
  aparelho.Telas = Hoje
  sistema.focos = []
  sistema.rolagens = []
})

// O banco de teste responde em outra volta do laço de eventos.
const esperar = () => act(async () => new Promise<void>((seguir) => setTimeout(seguir, 20)))

async function abrirApp() {
  const app = await renderizar(<Layout />)
  await esperar()
  return app
}

const escrever = (app: TestInstance, texto: string) =>
  act(async () =>
    (achar(app, 'TextInput', 'Apelido').props.onChangeText as (valor: string) => void)(texto),
  )

const escolherAno = async (app: TestInstance, ano: string) => {
  await tocar(app, 'Pressable', 'Escolher o ano escolar')
  await tocar(todos(app, 'Modal')[0]!, 'Pressable', ano)
}

const abrirDiario = async (app: TestInstance) => {
  await tocar(app, 'Pressable', 'Abrir diário')
  await esperar()
}

const perfis = () =>
  conexao.getAllAsync('SELECT apelido, ano_escolar, localidade FROM perfil ORDER BY rowid', [])

it('sem perfil, abre nas boas-vindas; com apelido e ano, guarda e vai para o app', async () => {
  const app = await abrirApp()
  expect(todos(app, 'Hoje')).toEqual([])

  await escrever(app, ' Léo ')
  await escolherAno(app, '3º ano')
  expect(todos(app, 'Modal')).toEqual([])
  achar(app, 'Pressable', 'Ano escolar: 3º ano')
  await abrirDiario(app)

  expect(todos(app, 'Hoje')[0]?.props).toMatchObject({ apelido: 'Léo', anoEscolar: 3 })
  expect(todos(app, 'TextInput')).toEqual([])
  expect(await perfis()).toEqual([{ apelido: 'Léo', ano_escolar: 3, localidade: 'br' }])
})

it('com perfil guardado, as boas-vindas não voltam ao reabrir', async () => {
  const primeira = await abrirApp()
  await escrever(primeira, 'Léo')
  await escolherAno(primeira, '8º ano')
  await abrirDiario(primeira)

  const segunda = await abrirApp()

  expect(todos(segunda, 'Hoje')[0]?.props).toMatchObject({ apelido: 'Léo', anoEscolar: 8 })
  expect(todos(segunda, 'TextInput')).toEqual([])
})

it('pede só o apelido e o ano escolar', async () => {
  const app = await abrirApp()
  expect(todos(app, 'TextInput').map(({ props }) => props.accessibilityLabel)).toEqual(['Apelido'])
  expect(todos(app, 'Pressable').map(textoDe)).toEqual([
    'Escolher o ano escolar',
    'Abrir diário',
    'Já tenho uma cópia',
  ])
})

it('explica onde ficam os registros, o que o app não substitui e que o plano pode esperar', async () => {
  const texto = textoDe(await abrirApp())
  expect(texto).toContain('ficam só neste aparelho')
  expect(texto).toContain('Não substitui a escola, a equipe clínica nem orientação jurídica')
  expect(texto).toContain('do PEI podem ficar para depois')
})

it('sem apelido, diz o que falta e não guarda', async () => {
  const app = await abrirApp()
  await escrever(app, '   ')
  await abrirDiario(app)
  expect(textoDe(app)).toContain('Escreva um apelido para começar.')
  expect(await perfis()).toEqual([])

  await escrever(app, 'Léo')
  expect(textoDe(app)).not.toContain('Escreva um apelido para começar.')
})

it('sem apelido, leva o foco e a rolagem até o campo', async () => {
  const app = await abrirApp()
  const medido = todos(app, 'View').filter((no) => no.props.onLayout)
  expect(medido).toHaveLength(1)
  achar(medido[0]!, 'TextInput', 'Apelido')
  await act(async () => medido[0]!.props.onLayout({ nativeEvent: { layout: { y: 340 } } }))
  expect(sistema.focos).toEqual([])

  await abrirDiario(app)
  expect(sistema.focos).toEqual(['Apelido'])
  expect(sistema.rolagens).toEqual([340])
})

it('sem o ano, abre a lista de anos e não guarda', async () => {
  const app = await abrirApp()
  await escrever(app, 'Léo')
  await abrirDiario(app)
  const [folha] = todos(app, 'Modal')
  expect(
    todos(folha!, 'Pressable').filter((no) => no.props.accessibilityRole === 'radio'),
  ).toHaveLength(14)
  expect(await perfis()).toEqual([])
})

it('se não conseguir guardar, avisa, mantém o que foi escrito e deixa tentar de novo', async () => {
  const app = await abrirApp()
  await escrever(app, 'Léo')
  await escolherAno(app, '3º ano')
  await conexao.execAsync(
    "CREATE TRIGGER falha BEFORE INSERT ON perfil BEGIN SELECT RAISE(ABORT, 'disco cheio'); END",
  )
  await abrirDiario(app)
  expect(textoDe(app)).toContain('Não foi possível guardar agora.')
  expect(achar(app, 'TextInput', 'Apelido').props.value).toBe('Léo')

  await conexao.execAsync('DROP TRIGGER falha')
  await abrirDiario(app)
  expect(todos(app, 'Hoje')).toHaveLength(1)
  expect(await perfis()).toHaveLength(1)
})

it('se não conseguir ler o perfil, não oferece criar outro diário e deixa tentar de novo', async () => {
  await conexao.runAsync(
    "INSERT INTO perfil (id, apelido, ano_escolar, localidade, criado_em) VALUES ('p1', 'Léo', 8, 'br', '2026-03-10T15:00:00.000Z')",
    [],
  )
  let falhar = true
  aparelho.banco = {
    ...conexao,
    getFirstAsync: async (...consulta: Parameters<Conexao['getFirstAsync']>) => {
      if (falhar) throw new Error('leitura falhou')
      return conexao.getFirstAsync(...consulta)
    },
  }
  const app = await abrirApp()
  expect(textoDe(app)).toContain('Não foi possível abrir o diário')
  expect(todos(app, 'TextInput')).toEqual([])

  falhar = false
  await tocar(app, 'Pressable', 'Tentar de novo')
  await esperar()
  expect(todos(app, 'Hoje')[0]?.props.apelido).toBe('Léo')
})
