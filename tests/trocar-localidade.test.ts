import { act, createElement, Fragment, useEffect } from 'react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import Layout from '../app/_layout'
import type { Conexao } from '@/data/banco/conexao'
import { conexaoDeTeste } from '@/data/banco/conexao-de-teste'
import { migrar } from '@/data/banco/migrar'
import { criarRepositorios } from '@/data/repositorios'
import type { Localidade } from '@/domain/localidade'
import { novoRascunho } from '@/domain/rascunho'
import { TelaDiario } from '@/features/diario/TelaDiario'
import { useLocalidade, useTextos } from '@/features/localidade/LocalidadeProvider'
import { useEditarPerfil } from '@/features/perfil/PortaDoPerfil'
import { LOCALIDADE_PADRAO } from '@/localidades'
import { desmontarTudo, renderizar, textoDe } from './apoio/renderizar'

// O app sobre um SQLite de verdade. A abertura cifrada e a navegação são de mentira.
const aparelho = vi.hoisted(() => ({
  banco: undefined as unknown,
  Telas: (): React.ReactNode => null,
}))

vi.mock('expo-crypto', () => ({ randomUUID: () => 'id' }))
vi.mock('@/data/banco/banco', () => ({
  abrirBanco: async () => ({ tipo: 'aberto', banco: aparelho.banco }),
}))
vi.mock('expo-status-bar', () => ({ StatusBar: () => null }))
vi.mock('expo-system-ui', () => ({ setBackgroundColorAsync: async () => undefined }))
vi.mock('expo-router', () => ({
  DefaultTheme: { colors: {} },
  Stack: Object.assign(() => createElement(aparelho.Telas), { Screen: () => null }),
  ThemeProvider: ({ children }: { children: React.ReactNode }) =>
    createElement(Fragment, null, children),
  useFocusEffect: (efeito: () => void) => useEffect(efeito, [efeito]),
  useRouter: () => ({ navigate: () => {} }),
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
let conexao: Conexao
/** Muda o que aparece e guarda o código no perfil, como a escolha de Ajustes vai fazer. */
let trocar: (localidade: Localidade) => Promise<void>

function OutraTela() {
  const { localidade, trocarLocalidade } = useLocalidade()
  const editarPerfil = useEditarPerfil()
  useEffect(() => {
    trocar = async (nova) => {
      trocarLocalidade(nova)
      await editarPerfil({ localidade: nova.codigo })
    }
  })
  useEffect(() => void montou(), [])
  return createElement('Text', null, localidade.anosEscolares[8])
}

function TelaComTermos() {
  return createElement('Text', null, useTextos().boasVindas.avisos.plano)
}

function Telas() {
  return createElement(
    Fragment,
    null,
    createElement(TelaComTermos),
    createElement(OutraTela),
    createElement(TelaDiario),
  )
}

async function abrir() {
  const app = await renderizar(createElement(Layout))
  await vi.waitFor(async () => {
    await act(async () => new Promise<void>((seguir) => setTimeout(seguir, 5)))
    expect(textoDe(app)).toContain(NOTA)
  })
  return () => textoDe(app)
}

const NOTA = 'O professor de apoio citou o PEI na conversa.'

/** Um diário com algo em cada tabela. */
async function preencher() {
  let ultimo = 0
  const { perfis, metas, apoios, revisoes, registros, rascunhos } = criarRepositorios(conexao, {
    novoId: () => `id-${++ultimo}`,
    agora: () => new Date('2026-03-10T15:00:00.000Z'),
  })
  const { id } = await perfis.criar({ apelido: 'Léo', anoEscolar: 8, localidade: 'br' })
  await metas.criar(id, { texto: 'Pedir uma pausa' })
  const apoio = await apoios.criar(id, { texto: 'Tempo extra' })
  await revisoes.responder(apoio.id, '2026-03-04', 'parte')
  await registros.criar(id, { tipo: 'dia_completo', data: '2026-03-02' })
  await registros.criar(id, { tipo: 'dia_encurtado', data: '2026-03-03', horasFora: 1.5 })
  await registros.criar(id, { tipo: 'ficar_em_casa', data: '2026-03-04' })
  await registros.criar(id, { tipo: 'incidente', data: '2026-03-05', papel: 'direcao' })
  await registros.criar(id, { tipo: 'funcionou', data: '2026-03-06', apoioId: apoio.id })
  const conversa = await registros.criar(id, {
    tipo: 'conversa',
    data: '2026-03-06',
    nota: NOTA,
    papel: 'professor',
    meio: 'whatsapp',
    aguardandoResposta: true,
  })
  await registros.editar(conversa.id, { respondidaEm: '2026-03-07' })
  await rascunhos.guardar(id, { ...novoRascunho('incidente', '2026-03-10'), nota: 'O sinal' })
}

/** Todas as linhas de todas as tabelas, também das que ainda vierem. */
async function retrato() {
  const tabelas = await conexao.getAllAsync<{ name: string }>(
    "SELECT name FROM sqlite_schema WHERE type = 'table' AND name NOT LIKE 'sqlite_%'",
    [],
  )
  const linhas = tabelas.map(async ({ name }) => [
    name,
    await conexao.getAllAsync<Record<string, unknown>>(`SELECT rowid, * FROM ${name}`, []),
  ])
  return Object.fromEntries(await Promise.all(linhas)) as Record<string, Record<string, unknown>[]>
}

beforeEach(async () => {
  conexao = conexaoDeTeste()
  await migrar(conexao)
  await preencher()
  aparelho.banco = conexao
  aparelho.Telas = Telas
  montou.mockClear()
})
afterEach(desmontarTudo)

it('muda os termos das telas abertas na hora, sem montar de novo', async () => {
  const tela = await abrir()
  expect(tela()).toContain('apoios do PEI')
  expect(tela()).toContain('8º ano')

  await act(async () => trocar(FICTICIA))

  expect(tela()).toContain('apoios do XYZ')
  expect(tela()).not.toContain('apoios do PEI')
  expect(tela()).toContain('Etapa 8')
  expect(montou).toHaveBeenCalledOnce()
})

it('só muda o código do lugar no perfil: nenhum registro, versão ou rascunho é alterado', async () => {
  const tela = await abrir()
  const antes = await retrato()
  expect(Object.values(antes).every((linhas) => linhas.length > 0)).toBe(true)
  expect(antes.registro).toHaveLength(6)

  await act(async () => trocar(FICTICIA))

  const { perfil, ...resto } = antes
  expect(await retrato()).toEqual({ ...resto, perfil: [{ ...perfil![0], localidade: 'teste' }] })
  // O que a família escreveu continua como estava, mesmo com uma palavra do outro lugar.
  expect(tela()).toContain(NOTA)
})
