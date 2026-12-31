import { act, createElement, Fragment } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { TestInstance } from 'test-renderer'

import Layout from '../app/_layout'
import type { Conexao } from '@/data/banco/conexao'
import { conexaoDeTeste } from '@/data/banco/conexao-de-teste'
import { migrar } from '@/data/banco/migrar'
import { CORES } from '@/design-system/tokens'
import { TelaAjustes } from '@/features/ajustes/TelaAjustes'
import { TelaDeComponentes } from '@/features/componentes/TelaDeComponentes'
import { usePerfil } from '@/features/perfil/PortaDoPerfil'
import { contraste } from './apoio/contraste'
import { fundoDe } from './apoio/fundo'
import { mudarModoDoAparelho, mudarMovimentoDoAparelho, sistema } from './apoio/react-native'
import {
  achar,
  desmontarTudo,
  estiloDe,
  renderizar,
  textoDe,
  tocar,
  todos,
} from './apoio/renderizar'

// O app inteiro sobre um SQLite de verdade. A abertura cifrada, a navegação e o disco são de mentira.
const aparelho = vi.hoisted(() => ({
  banco: undefined as unknown,
  Telas: (): React.ReactNode => null,
  disco: new Map<string, string>(),
  discoCheio: false,
  montagens: 0,
}))
const ARQUIVO = '/app/SQLite/pitoku.aparencia.json'

vi.mock('expo-sqlite', () => ({ defaultDatabaseDirectory: '/app/SQLite' }))
vi.mock('expo-file-system', () => ({
  Directory: class {
    constructor(readonly uri: string) {}
  },
  File: class {
    readonly caminho: string
    constructor(pasta: { uri: string }, nome: string) {
      this.caminho = `${pasta.uri.replace('file://', '')}/${nome}`
    }
    get exists() {
      return aparelho.disco.has(this.caminho)
    }
    create() {
      if (aparelho.discoCheio) throw new Error('disco cheio')
      aparelho.disco.set(this.caminho, '')
    }
    textSync() {
      const conteudo = aparelho.disco.get(this.caminho)
      if (conteudo === undefined) throw new Error('não existe')
      return conteudo
    }
    writeSync(conteudo: string) {
      if (aparelho.discoCheio) throw new Error('disco cheio')
      aparelho.disco.set(this.caminho, conteudo)
    }
  },
}))
vi.mock('expo-crypto', () => ({ randomUUID: () => 'id' }))
vi.mock('@/data/banco/banco', () => ({
  abrirBanco: async () => ({ tipo: 'aberto', banco: aparelho.banco }),
}))
vi.mock('expo-status-bar', () => ({ StatusBar: () => null }))
vi.mock('expo-system-ui', () => ({ setBackgroundColorAsync: async () => undefined }))
vi.mock('expo-router', () => ({
  DefaultTheme: { colors: {} },
  Stack: Object.assign(
    ({ screenOptions }: { screenOptions: object }) =>
      createElement('Stack', screenOptions, createElement(aparelho.Telas)),
    { Screen: () => null },
  ),
  ThemeProvider: ({ children }: { children: React.ReactNode }) =>
    createElement(Fragment, null, children),
  useRouter: () => ({ canGoBack: () => true, back: () => {}, navigate: () => {} }),
}))

let conexao: Conexao

/** Uma tela que ficou aberta por baixo de Ajustes. */
function OutraTela() {
  const { apelido, anoEscolar } = usePerfil()
  return createElement('OutraTela', { apelido, anoEscolar, ref: contarMontagem })
}
const contarMontagem = (no: unknown) => void (no && aparelho.montagens++)

function Telas() {
  return (
    <>
      <OutraTela />
      <TelaAjustes />
    </>
  )
}

function AjustesEComponentes() {
  return (
    <>
      <TelaAjustes />
      <TelaDeComponentes />
    </>
  )
}

beforeEach(async () => {
  conexao = conexaoDeTeste()
  await migrar(conexao)
  await conexao.runAsync(
    "INSERT INTO perfil (id, apelido, ano_escolar, localidade, criado_em) VALUES ('p1', 'Léo', 8, 'br', '2026-03-10T15:00:00.000Z')",
    [],
  )
  aparelho.banco = conexao
  aparelho.disco.clear()
  Object.assign(aparelho, { discoCheio: false, montagens: 0 })
  aparelho.Telas = Telas
  Object.assign(sistema, {
    modo: 'light',
    modoFixado: 'auto',
    reduzirMovimento: false,
    alertas: [],
    focos: [],
  })
})

afterEach(desmontarTudo)

// O banco de teste responde em outra volta do laço de eventos.
const esperar = () => act(async () => new Promise<void>((seguir) => setTimeout(seguir, 20)))

async function abrirApp() {
  const app = await renderizar(<Layout />)
  await esperar()
  return app
}

const corDoTitulo = (app: TestInstance) => estiloDe(achar(app, 'Text', 'Ajustes')).color
const animacao = (app: TestInstance) => todos(app, 'Stack')[0]!.props.animation
const marcadas = (app: TestInstance) =>
  todos(app, 'Pressable')
    .filter((no) => (no.props.accessibilityState as { checked?: boolean })?.checked)
    .map((no) => textoDe(todos(no, 'Text')[0]!))
const perfilGuardado = () =>
  conexao.getFirstAsync('SELECT apelido, ano_escolar AS ano, localidade FROM perfil', [])
const escrever = (app: TestInstance, texto: string) =>
  act(async () =>
    (achar(app, 'TextInput', 'Apelido').props.onChangeText as (valor: string) => void)(texto),
  )

describe('modo claro ou escuro', () => {
  it('sem escolha, segue o aparelho, mesmo quando ele muda com o app aberto', async () => {
    const app = await abrirApp()
    expect(marcadas(app)).toEqual(['Como no aparelho', 'Como no aparelho'])
    expect(corDoTitulo(app)).toBe(CORES.claro.texto)
    await act(async () => mudarModoDoAparelho('dark'))
    expect(corDoTitulo(app)).toBe(CORES.escuro.texto)
  })

  it('fixado, vale na hora, não muda com o aparelho e continua ao reabrir', async () => {
    const app = await abrirApp()
    await tocar(app, 'Pressable', 'Sempre escuro')
    expect(corDoTitulo(app)).toBe(CORES.escuro.texto)
    expect(aparelho.montagens).toBe(1)

    await act(async () => mudarModoDoAparelho('dark'))
    await act(async () => mudarModoDoAparelho('light'))
    expect(corDoTitulo(app)).toBe(CORES.escuro.texto)

    sistema.modoFixado = 'auto' // O sistema esquece quando o app fecha.
    const reaberto = await abrirApp()
    expect(corDoTitulo(reaberto)).toBe(CORES.escuro.texto)
    expect(marcadas(reaberto)).toEqual(['Sempre escuro', 'Como no aparelho'])
  })

  it('pode voltar a seguir o aparelho', async () => {
    const app = await abrirApp()
    await tocar(app, 'Pressable', 'Sempre escuro')
    await tocar(
      todos(app, 'View').find((no) => no.props.accessibilityRole === 'radiogroup')!,
      'Pressable',
      'Como no aparelho',
    )
    expect(corDoTitulo(app)).toBe(CORES.claro.texto)
  })

  it('a tela interna de componentes mostra e muda o mesmo modo', async () => {
    aparelho.Telas = AjustesEComponentes
    const app = await abrirApp()
    await tocar(app, 'Pressable', 'Sempre escuro')
    expect(marcadas(app)).toEqual(expect.arrayContaining(['Sempre escuro', 'Escuro']))

    await tocar(app, 'Pressable', 'Claro')
    expect(marcadas(app)).toEqual(expect.arrayContaining(['Sempre claro', 'Claro']))
    expect(corDoTitulo(app)).toBe(CORES.claro.texto)
  })
})

describe('movimento', () => {
  it('acompanha o aparelho, mesmo quando ele muda com o app aberto', async () => {
    const app = await abrirApp()
    expect(animacao(app)).toBeUndefined()
    await act(async () => mudarMovimentoDoAparelho(true))
    expect(animacao(app)).toBe('none')
  })

  it('reduzido só no Pitoku, para telas e folhas na hora e continua ao reabrir', async () => {
    const app = await abrirApp()
    await tocar(app, 'Pressable', 'ReduzidoAs telas trocam sem animação.')
    expect(animacao(app)).toBe('none')
    await tocar(app, 'Pressable', 'Mudar o ano escolar')
    expect(todos(app, 'Modal')[0]!.props.animationType).toBe('none')
    expect(animacao(await abrirApp())).toBe('none')
  })

  it('não oferece ligar a animação contra o aparelho', async () => {
    sistema.reduzirMovimento = true
    const app = await abrirApp()
    const [, grupo] = todos(app, 'View').filter((no) => no.props.accessibilityRole === 'radiogroup')
    for (const opcao of todos(grupo!, 'Pressable')) {
      await act(async () => (opcao.props.onPress as () => void)())
      expect(animacao(app)).toBe('none')
    }
  })
})

describe('onde a aparência fica', () => {
  it('fora do banco, sem nada do perfil', async () => {
    const app = await abrirApp()
    await tocar(app, 'Pressable', 'Sempre claro')
    expect([...aparelho.disco]).toEqual([
      [ARQUIVO, JSON.stringify({ tema: 'claro', movimento: 'sistema' })],
    ])
  })

  it('se não der para guardar, vale agora e a tela avisa', async () => {
    aparelho.discoCheio = true
    const app = await abrirApp()
    await tocar(app, 'Pressable', 'Sempre escuro')
    expect(corDoTitulo(app)).toBe(CORES.escuro.texto)
    expect(textoDe(app)).toContain('não foi possível guardar')

    aparelho.discoCheio = false
    await tocar(app, 'Pressable', 'Sempre claro')
    expect(textoDe(app)).not.toContain('não foi possível guardar')
  })

  it('um arquivo estragado não impede de abrir', async () => {
    aparelho.disco.set(ARQUIVO, '{"tema":')
    expect(marcadas(await abrirApp())).toEqual(['Como no aparelho', 'Como no aparelho'])
  })
})

describe('perfil', () => {
  it('o apelido novo aparece na hora em todas as telas, sem refazê-las', async () => {
    const app = await abrirApp()
    await tocar(app, 'Pressable', 'Mudar o apelido')
    await escrever(app, ' Leo ')
    await tocar(app, 'Pressable', 'Guardar apelido')
    await esperar()
    expect(todos(app, 'Modal')).toEqual([])
    expect(textoDe(app)).toContain('Apelido: Leo')
    expect(todos(app, 'OutraTela')[0]!.props.apelido).toBe('Leo')
    expect(aparelho.montagens).toBe(1)
    expect(await perfilGuardado()).toEqual({ apelido: 'Leo', ano: 8, localidade: 'br' })
  })

  it('sem apelido, diz o que falta e não guarda', async () => {
    const app = await abrirApp()
    await tocar(app, 'Pressable', 'Mudar o apelido')
    await escrever(app, '  ')
    await tocar(app, 'Pressable', 'Guardar apelido')
    expect(textoDe(app)).toContain('Escreva um apelido para guardar.')
    expect(sistema.focos).toEqual(['Apelido'])
    expect(await perfilGuardado()).toMatchObject({ apelido: 'Léo' })
  })

  it('fechar com o apelido mudado pergunta antes; sem mudança, não', async () => {
    const app = await abrirApp()
    await tocar(app, 'Pressable', 'Mudar o apelido')
    await tocar(app, 'Pressable', 'Fechar')
    expect(todos(app, 'Modal')).toEqual([])
    expect(sistema.alertas).toEqual([])

    await tocar(app, 'Pressable', 'Mudar o apelido')
    await escrever(app, 'Bia')
    await tocar(app, 'Pressable', 'Fechar')
    expect(sistema.alertas[0]?.titulo).toBe('Sair sem guardar?')
    expect(todos(app, 'Modal')).toHaveLength(1)
    await act(async () => sistema.alertas[0]!.botoes[1]!.onPress!())
    expect(todos(app, 'Modal')).toEqual([])
    expect(await perfilGuardado()).toMatchObject({ apelido: 'Léo' })
  })

  it('o ano é guardado no toque', async () => {
    const app = await abrirApp()
    await tocar(app, 'Pressable', 'Mudar o ano escolar')
    await tocar(app, 'Pressable', '9º ano')
    await esperar()
    expect(textoDe(app)).toContain('Ano escolar: 9º ano')
    expect(todos(app, 'OutraTela')[0]!.props.anoEscolar).toBe(9)
    expect(await perfilGuardado()).toEqual({ apelido: 'Léo', ano: 9, localidade: 'br' })
  })

  it('se não der para guardar, mantém o de antes e avisa', async () => {
    await conexao.execAsync(
      "CREATE TRIGGER falha BEFORE UPDATE ON perfil BEGIN SELECT RAISE(ABORT, 'disco cheio'); END",
    )
    const app = await abrirApp()
    await tocar(app, 'Pressable', 'Mudar o ano escolar')
    await tocar(app, 'Pressable', '9º ano')
    await esperar()
    expect(textoDe(app)).toContain('Não foi possível guardar o ano agora.')
    expect(textoDe(app)).toContain('Ano escolar: 8º ano')

    await tocar(app, 'Pressable', 'Mudar o apelido')
    await escrever(app, 'Bia')
    await tocar(app, 'Pressable', 'Guardar apelido')
    await esperar()
    expect(textoDe(app)).toContain('O que você escreveu continua aqui.')
    expect(achar(app, 'TextInput', 'Apelido').props.value).toBe('Bia')
  })

  it('mostra a localidade sem oferecer uma escolha que não existe', async () => {
    const app = await abrirApp()
    expect(textoDe(app)).toContain('Lugar da escola: Brasil · PEI / PAEE')
    expect(
      todos(app, 'Pressable')
        .map(textoDe)
        .filter((texto) => /lugar|localidade|brasil/i.test(texto)),
    ).toEqual([])
  })
})

it('reúne cópia, restauração e apagar tudo, e diz que não há som nem notificação', async () => {
  const app = await abrirApp()
  for (const botao of ['Guardar uma cópia', 'Trazer uma cópia', 'Ver como apagar tudo']) {
    achar(app, 'Pressable', botao)
  }
  expect(textoDe(app)).toContain('não toca som e não envia notificações')
  expect(textoDe(app)).not.toContain('Em construção')
})

it.each(['light', 'dark'] as const)('tem contraste AA no modo %s', async (modo) => {
  sistema.modo = modo
  const app = await abrirApp()
  for (const pressed of [false, true]) {
    for (const texto of todos(app, 'Text')) {
      const cor = estiloDe(texto).color as string
      expect(contraste(cor, fundoDe(texto, pressed)), textoDe(texto)).toBeGreaterThanOrEqual(4.5)
    }
  }
})
