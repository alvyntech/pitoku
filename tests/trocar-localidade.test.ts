import { act, createElement, Fragment, useEffect, useState } from 'react'
import { createRoot, type JsonNode } from 'test-renderer'
import { beforeEach, expect, it, vi } from 'vitest'
import Layout from '../app/_layout'
import type { Localidade } from '@/domain/localidade'
import { TelaInicial } from '@/features/inicio/TelaInicial'
import { useLocalidade } from '@/features/localidade/LocalidadeProvider'
import { LOCALIDADE_PADRAO } from '@/localidades'

const navegador = vi.hoisted(() => ({ Telas: (): React.ReactNode => null }))

vi.mock('react-native', () => ({
  ScrollView: 'ScrollView',
  Text: 'Text',
  StyleSheet: { create: (estilos: object) => estilos },
  useColorScheme: () => 'light',
}))
vi.mock('react-native-safe-area-context', () => ({ SafeAreaView: 'SafeAreaView' }))
vi.mock('expo-status-bar', () => ({ StatusBar: () => null }))
vi.mock('expo-router', () => ({ Stack: () => createElement(navegador.Telas) }))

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
  ajuda: { siglas: [], fontes: [] },
}

const REGISTROS = [{ id: 'r1', tipo: 'conversa', nota: 'Perguntei sobre o PEI.', anoEscolar: 8 }]

const montou = vi.fn()
let trocar: (localidade: Localidade) => void
let registros: typeof REGISTROS

function Diario() {
  const { localidade, trocarLocalidade } = useLocalidade()
  const [guardados] = useState(REGISTROS)
  useEffect(() => {
    trocar = trocarLocalidade
    registros = guardados
  })
  useEffect(() => void montou(), [])
  return guardados.map(({ id, nota, anoEscolar }) =>
    createElement('Text', { key: id }, `${localidade.anosEscolares[anoEscolar]}: ${nota}`),
  )
}

function Telas() {
  return createElement(Fragment, null, createElement(TelaInicial), createElement(Diario))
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
  expect(tela()).toContain('8º ano:')

  await act(async () => trocar(FICTICIA))

  expect(tela()).toContain('acompanhar o XYZ.')
  expect(tela()).not.toContain('acompanhar o PEI.')
  expect(tela()).toContain('Etapa 8:')
  expect(montou).toHaveBeenCalledOnce()
})

it('não altera o que a família escreveu', async () => {
  const antes = structuredClone(REGISTROS)
  const tela = await abrir()

  await act(async () => trocar(FICTICIA))

  expect(tela()).toContain('Perguntei sobre o PEI.')
  expect(registros).toBe(REGISTROS)
  expect(registros).toEqual(antes)
})
