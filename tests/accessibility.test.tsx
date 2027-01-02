import { act, useEffect, type ReactElement } from 'react'
import { View } from 'react-native'
import type { TestInstance } from 'test-renderer'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { Connection } from '@/data/database/connection'
import { testConnection } from '@/data/database/test-connection'
import { migrate } from '@/data/database/migrate'
import { createRepositories } from '@/data/repositories'
import { HelpScreen } from '@/features/help/HelpScreen'
import { SettingsScreen } from '@/features/settings/SettingsScreen'
import { EraseAllScreen } from '@/features/erase/EraseAllScreen'
import { AppearanceProvider } from '@/features/appearance/AppearanceProvider'
import { DatabaseGate } from '@/features/database/DatabaseGate'
import { SaveBackupScreen } from '@/features/backup/SaveBackupScreen'
import { RestoreBackupScreen } from '@/features/backup/RestoreBackupScreen'
import { DiaryScreen } from '@/features/diary/DiaryScreen'
import { EntryScreen } from '@/features/diary/EntryScreen'
import { TodayScreen } from '@/features/today/TodayScreen'
import { RegionProvider } from '@/features/region/RegionProvider'
import { TABS } from '@/features/navigation/tabs'
import { TabBar } from '@/features/navigation/TabBar'
import { ProfileGate } from '@/features/profile/ProfileGate'
import { PlanScreen } from '@/features/plan/PlanScreen'
import { EditEntryScreen } from '@/features/entry/EditEntryScreen'
import { NewEntryScreen } from '@/features/entry/NewEntryScreen'
import { MeetingScreen } from '@/features/meeting/MeetingScreen'
import { WeeklyReviewScreen } from '@/features/weekly-review/WeeklyReviewScreen'
import { AboutScreen } from '@/features/about/AboutScreen'
import { contraste } from './helpers/contrast'
import { ancestrais, ehVeu, fundoDe } from './helpers/background'
import { medir } from './helpers/measure'
import { Platform, sistema } from './helpers/react-native'
import { margens } from './helpers/react-native-safe-area-context'
import {
  achar,
  desmontarTudo,
  estiloDe,
  nomeDe,
  renderizar,
  textoDe,
  tocar,
  todos,
} from './helpers/render'

// As telas de verdade, com dados, conferidas como o leitor de tela e a letra grande as encontram.
// Não substitui um aparelho: o roteiro está em docs/design/conventions/leitor-de-tela.md.
const aparelho = vi.hoisted(() => ({
  banco: undefined as unknown,
  parametros: {} as Record<string, string>,
  back: vi.fn(),
}))
let ultimoId = 0
vi.mock('expo-crypto', () => ({ randomUUID: () => `novo-${++ultimoId}` }))
vi.mock('expo-constants', () => ({ default: { expoConfig: { version: '1.0.0' } } }))
vi.mock('@/data/database/database', () => ({
  openDatabase: async () => ({ type: 'open', database: aparelho.banco }),
}))
vi.mock('expo-router', () => ({
  useRouter: () => ({
    canGoBack: () => true,
    back: aparelho.back,
    navigate: () => {},
    setParams: () => {},
    dismissTo: () => {},
  }),
  useLocalSearchParams: () => aparelho.parametros,
  usePreventRemove: () => {},
  useFocusEffect: (efeito: () => () => void) => useEffect(efeito, [efeito]),
}))

let conexao: Connection

async function guardarExemplos() {
  let id = 0
  const repositorios = createRepositories(conexao, {
    newId: () => `id-${++id}`,
    now: () => new Date(),
  })
  const { profiles: perfis, entries: registros, goals: metas, supports: apoios } = repositorios
  // O apelido mais longo que o campo aceita.
  const perfil = (await perfis.create({ nickname: 'Maria Clara Wandaw', grade: 8, region: 'br' }))
    .id
  const conversa = await registros.create(perfil, {
    type: 'chat',
    date: '2026-12-22',
    note: 'Perguntei sobre a prova adaptada.',
    waiting: true,
  })
  await registros.create(perfil, {
    type: 'worked',
    date: '2026-12-23',
    note: 'O roteiro visual ajudou.',
  })
  await registros.create(perfil, { type: 'short_day', date: '2026-12-23', hoursOut: 1.5 })
  await registros.create(perfil, {
    type: 'incident',
    date: '2026-12-24',
    note: 'O sinal tocou na leitura.',
  })
  await metas.create(perfil, { text: 'Participar em grupo', criterion: null })
  await metas.create(perfil, { text: 'Começar a tarefa', criterion: 'Em 3 de 5 atividades' })
  await apoios.create(perfil, { text: 'Lugar perto da professora ou do professor' })
  await apoios.create(perfil, { text: 'Pausa em local tranquilo' })
  aparelho.parametros = { id: conversa.id }
}

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 25, 15) })
  conexao = testConnection()
  await migrate(conexao)
  aparelho.banco = conexao
  aparelho.back.mockClear()
  Object.assign(sistema, { modo: 'light', modoFixado: 'auto', fontScale: 1, largura: 390 })
  Object.assign(margens, { top: 20, right: 0, bottom: 0, left: 0 })
  Platform.OS = 'ios'
})
afterEach(async () => {
  await desmontarTudo()
  vi.useRealTimers()
})

// O banco de teste responde em outra volta do laço de eventos.
const esperar = () => act(async () => new Promise<void>((seguir) => setTimeout(seguir, 20)))
const botao = (nome: string) => async (tela: TestInstance) => {
  await tocar(tela, 'Pressable', nome)
  await esperar()
}

function NaAba({ indice, children }: { indice: number; children: ReactElement }) {
  const routes = TABS.map(({ route: rota }) => ({ key: rota, name: rota }))
  return (
    <View style={{ flex: 1 }}>
      {children}
      <TabBar state={{ index: indice, routes }} emitter={{} as never} navigateToTab={() => {}} />
    </View>
  )
}

type Passo = (tela: TestInstance) => Promise<void>
type Cenario = [nome: string, tela: ReactElement, passos?: Passo[]]

const CENARIOS: Cenario[] = [
  [
    'Hoje',
    <NaAba key="a" indice={0}>
      <TodayScreen />
    </NaAba>,
  ],
  [
    'Hoje, com o aviso',
    <NaAba key="b" indice={0}>
      <TodayScreen />
    </NaAba>,
    [botao('Dia completo')],
  ],
  [
    'Diário',
    <NaAba key="c" indice={1}>
      <DiaryScreen />
    </NaAba>,
  ],
  [
    'Diário, escolhendo o tipo',
    <DiaryScreen key="d" />,
    [botao('Todos os tipos. Tipo de registro')],
  ],
  [
    'Plano',
    <NaAba key="e" indice={2}>
      <PlanScreen />
    </NaAba>,
  ],
  [
    'Plano, com o aviso',
    <NaAba key="f" indice={2}>
      <PlanScreen />
    </NaAba>,
    [botao('Arquivar: Participar em grupo')],
  ],
  [
    'Plano, nova meta sem texto',
    <PlanScreen key="g" />,
    [botao('Adicionar meta'), botao('Guardar meta')],
  ],
  ['Plano, novo apoio', <PlanScreen key="h" />, [botao('Adicionar apoio')]],
  [
    'Reunião',
    <NaAba key="i" indice={3}>
      <MeetingScreen />
    </NaAba>,
  ],
  ['Reunião, com os itens', <MeetingScreen key="j" />, [botao('Ver os itens: O que funcionou')]],
  [
    'Reunião, escolhendo as seções',
    <MeetingScreen key="k" />,
    [botao('Todas as seções. O que incluir')],
  ],
  ['Reunião, texto completo', <MeetingScreen key="l" />, [botao('Ver o texto completo')]],
  ['Registro', <EntryScreen key="m" />],
  ['Registro, com o aviso', <EntryScreen key="n" />, [botao('Marcar como respondida')]],
  ['Registro apagado', <EntryScreen key="o" />, [botao('Apagar registro')]],
  ['Novo registro, escolhendo o tipo', <NewEntryScreen key="p" />],
  ['Novo registro, formulário', <NewEntryScreen key="q" />, [botao('Conversa')]],
  ['Editar registro', <EditEntryScreen key="r" />],
  ['Apoios da semana', <WeeklyReviewScreen key="s" />],
  ['Ajustes', <SettingsScreen key="t" />],
  ['Guardar cópia, sem senha', <SaveBackupScreen key="u" />, [botao('Criar a cópia')]],
  ['Trazer cópia', <RestoreBackupScreen key="v" />],
  ['Apagar tudo', <EraseAllScreen key="w" />],
  ['Ajuda', <HelpScreen key="x" />],
  ['Sobre', <AboutScreen key="y" />],
]

const montar = async (tela: ReactElement, passos: Passo[] = []) => {
  const raiz = await renderizar(
    <AppearanceProvider>
      <RegionProvider>
        <DatabaseGate>
          <ProfileGate>{tela}</ProfileGate>
        </DatabaseGate>
      </RegionProvider>
    </AppearanceProvider>,
  )
  await esperar()
  await esperar()
  for (const passo of passos) await passo(raiz)
  return raiz
}

/** A folha aberta cobre a tela e prende o leitor de tela. Sem folha, a tela inteira. */
const aVista = (raiz: TestInstance) => todos(raiz, 'Modal')[0] ?? raiz
const alvos = (raiz: TestInstance) =>
  todos(aVista(raiz), 'Pressable', 'TextInput').filter((no) => !ehVeu(no))
/** A folha da prévia é o desenho de um A4, e a letra dela não segue o sistema. */
const doPapel = (no: TestInstance) => no.props.allowFontScaling === false

const comAsBoasVindas: Cenario[] = [
  ['Boas-vindas', <TodayScreen key="1" />],
  ['Boas-vindas, sem apelido', <TodayScreen key="2" />, [botao('Abrir diário')]],
  ['Boas-vindas, escolhendo o ano', <TodayScreen key="3" />, [botao('Escolher o ano escolar')]],
  ['Boas-vindas, trazendo a cópia', <TodayScreen key="4" />, [botao('Já tenho uma cópia')]],
]
const TODOS = [
  ...comAsBoasVindas.map((cenario) => [cenario, false] as const),
  ...CENARIOS.map((cenario) => [cenario, true] as const),
].map(([[nome, tela, passos], comDados]) => ({ nome, tela, passos, comDados }))

describe.each(TODOS)('$nome', ({ tela, passos, comDados }) => {
  const abrir = async () => {
    if (comDados) await guardarExemplos()
    return montar(tela, passos)
  }

  it.each(['ios', 'android'] as const)(
    'todo controle tem papel e um nome só dele, no %s',
    async (so) => {
      Platform.OS = so
      const raiz = await abrir()
      const nomes = alvos(raiz).map((alvo) => {
        const nome = nomeDe(alvo)
        expect(nome.trim(), 'controle sem nome').not.toBe('')
        if (alvo.type === 'Pressable') expect(alvo.props.accessibilityRole, nome).toBeTruthy()
        // As respostas se repetem em cada apoio, que dá nome ao grupo.
        const grupo = ancestrais(alvo).find((no) => no.props.accessibilityRole === 'radiogroup')
        return grupo ? `${grupo.props.accessibilityLabel as string}: ${nome}` : nome
      })
      expect(nomes.length).toBeGreaterThan(0)
      expect(nomes.filter((nome, i) => nomes.indexOf(nome) !== i)).toEqual([])
      expect(
        todos(aVista(raiz), 'Text').some((no) => no.props.accessibilityRole === 'header'),
        'sem título',
      ).toBe(true)
    },
  )

  // O maior tamanho do iPhone vale 3,571 no React Native. O do Android vale 2.
  it.each([
    [320, 568, 3.571],
    [667, 375, 3.571],
    [375, 667, 3.571],
    [360, 640, 2],
  ])('em %i × %i, com a letra em %f, nada fica cortado', async (largura, altura, fontScale) => {
    Object.assign(sistema, { largura, fontScale })
    const raiz = await abrir()
    const inicio = todos(raiz, 'Modal')[0]?.children[0] ?? raiz.children[0]
    const caixa = medir(inicio as TestInstance, { width: largura, height: altura, fontScale })
    const rolagens = todos(aVista(raiz), 'ScrollView', 'SectionList')
    for (const rolagem of rolagens) {
      const { topo, base } = caixa(rolagem)
      expect(base - topo, 'a área que rola sumiu').toBeGreaterThanOrEqual(44)
      expect(base, 'a área que rola passa da tela').toBeLessThanOrEqual(altura + 0.5)
    }
    for (const no of [...todos(aVista(raiz), 'Text'), ...alvos(raiz)]) {
      if (doPapel(no)) continue
      const { esquerda, direita, base } = caixa(no)
      const nome = nomeDe(no)
      expect(esquerda, nome).toBeGreaterThanOrEqual(-0.5)
      expect(direita, nome).toBeLessThanOrEqual(largura + 0.5)
      const rola = ancestrais(no).some((item) => rolagens.includes(item))
      if (!rola)
        expect(base, `${nome}: fora da tela, sem como rolar`).toBeLessThanOrEqual(altura + 0.5)
      expect(no.props.numberOfLines, nome).toBeUndefined()
      expect(no.props.maxFontSizeMultiplier, nome).toBeUndefined()
    }
  })

  it.each(['light', 'dark'] as const)('contraste AA no modo %s', async (modo) => {
    sistema.modo = modo
    const raiz = await abrir()
    for (const pressed of [false, true]) {
      for (const texto of todos(raiz, 'Text')) {
        const cor = estiloDe(texto).color as string
        expect(contraste(cor, fundoDe(texto, pressed)), textoDe(texto)).toBeGreaterThanOrEqual(4.5)
      }
      for (const icone of todos(raiz, 'Svg')) {
        const cor = icone.props.stroke as string
        expect(contraste(cor, fundoDe(icone, pressed)), 'ícone').toBeGreaterThanOrEqual(3)
      }
    }
  })
})

describe('sair pelo gesto do VoiceOver', () => {
  it.each([
    ['uma tela por cima das abas', <EntryScreen key="1" />],
    ['o formulário', <NewEntryScreen key="2" />],
  ])('%s volta como pelo botão', async (_nome, tela) => {
    await guardarExemplos()
    const raiz = await montar(tela)
    const [moldura] = todos(raiz, 'KeyboardAvoidingView')
    // Sem isso, o React Native não cria a view no iPhone, e o gesto não chega a ninguém.
    expect(moldura!.props.collapsable).toBe(false)
    await act(async () => (moldura!.props.onAccessibilityEscape as () => void)())
    expect(aparelho.back).toHaveBeenCalledOnce()
  })
})

it('o botão da data diz para que ela serve, mesmo sem as dicas do leitor de tela', async () => {
  await guardarExemplos()
  const raiz = await montar(<TodayScreen />)
  const data = achar(raiz, 'Pressable', 'Sexta-feira, 25 de dezembro')
  expect(nomeDe(data)).toBe('Sexta-feira, 25 de dezembro. Dia do registro')
})
