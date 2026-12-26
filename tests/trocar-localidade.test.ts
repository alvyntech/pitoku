import { act, createElement, Fragment, useEffect } from 'react'
import { createRoot, type JsonNode } from 'test-renderer'
import { beforeEach, expect, it, vi } from 'vitest'
import Layout from '../app/_layout'
import type { Localidade } from '@/domain/localidade'
import { useLocalidade, useTextos } from '@/features/localidade/LocalidadeProvider'
import { LOCALIDADE_PADRAO } from '@/localidades'

const navegador = vi.hoisted(() => ({ Telas: (): React.ReactNode => null }))

vi.mock('react-native', () => ({
  AccessibilityInfo: {
    isReduceMotionEnabled: async () => false,
    addEventListener: () => ({ remove: () => {} }),
  },
  Pressable: 'Pressable',
  ScrollView: 'ScrollView',
  Text: 'Text',
  StyleSheet: { create: (estilos: object) => estilos },
  useColorScheme: () => 'light',
}))
vi.mock('react-native-safe-area-context', () => ({ SafeAreaView: 'SafeAreaView' }))
vi.mock('@/features/copia/arquivos', () => ({}))
vi.mock('@/data/copia/memoria', () => ({}))
vi.mock('expo-crypto', () => ({ randomUUID: () => 'id-1' }))
// Já com perfil: sem ele, o app abre nas boas-vindas.
const banco = {
  getFirstAsync: async () => ({ id: 'p1', apelido: 'Léo', anoEscolar: 8, localidade: 'br' }),
}
vi.mock('@/data/banco/banco', () => ({ abrirBanco: async () => ({ tipo: 'aberto', banco }) }))
vi.mock('expo-status-bar', () => ({ StatusBar: () => null }))
vi.mock('expo-system-ui', () => ({ setBackgroundColorAsync: async () => undefined }))
vi.mock('expo-router', () => ({
  DefaultTheme: { colors: {} },
  Stack: () => createElement(navegador.Telas),
  ThemeProvider: Fragment,
}))

// Um lugar inventado, só para provar a troca. Não é uma localidade do app.
const FICTICIA: Localidade = {
  codigo: 'teste',
  lugar: 'Lugar de teste',
  termos: {
    plano: { sigla: 'XYZ', nome: 'Plano de Teste' },
    rotuloDoPlano: 'XYZ',
    professorEspecializado: 'Professor(a) de teste',
    profissionalDeApoio: 'Apoio de teste',
  },
  anosEscolares: LOCALIDADE_PADRAO.anosEscolares.map((_, posicao) => `Etapa ${posicao}`),
  ajuda: { termos: [], canais: [], fontes: [] },
}

const montou = vi.fn()
let trocar: (localidade: Localidade) => void

function OutraTela() {
  const { localidade, trocarLocalidade } = useLocalidade()
  useEffect(() => {
    trocar = trocarLocalidade
  })
  useEffect(() => void montou(), [])
  return createElement('Text', null, localidade.anosEscolares[8])
}

function TelaComTermos() {
  return createElement('Text', null, useTextos().hoje.descricao)
}

function Telas() {
  return createElement(Fragment, null, createElement(TelaComTermos), createElement(OutraTela))
}

const textoDe = (no: JsonNode | null): string =>
  no === null ? '' : typeof no === 'string' ? no : no.children.map(textoDe).join('\n')

async function abrir() {
  const raiz = createRoot()
  await act(async () => raiz.render(createElement(Layout)))
  return () => textoDe(raiz.container.toJSON())
}

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  montou.mockClear()
  navegador.Telas = Telas
})

it('muda os termos das telas abertas na hora, sem montar de novo', async () => {
  const tela = await abrir()
  expect(tela()).toContain('acompanhar o PEI.')
  expect(tela()).toContain('8º ano')

  await act(async () => trocar(FICTICIA))

  expect(tela()).toContain('acompanhar o XYZ.')
  expect(tela()).not.toContain('acompanhar o PEI.')
  expect(tela()).toContain('Etapa 8')
  expect(montou).toHaveBeenCalledOnce()
})
