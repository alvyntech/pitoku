import { scrypt } from 'react-native-quick-crypto'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { FalhaDaCopia } from '@/domain/copia'
import type { Conexao } from '../banco/conexao'
import { novoRascunho } from '@/domain/rascunho'
import { conexaoDeTeste } from '../banco/conexao-de-teste'
import { migrar } from '../banco/migrar'
import { MIGRACOES } from '../banco/migracoes'
import { criarRepositorios } from '../repositorios'
import { abrir, fechar } from './cifra'
import { abrirCopia, criarCopia } from './copia'
import { conferirDiario, lerDiario, resumirDiario, trocarDiario } from './diario'

// A cifra continua de verdade. Só dá para saber se a derivação, que é a parte cara, foi chamada.
vi.mock('react-native-quick-crypto', async (original) => {
  const biblioteca = await original<typeof import('node:crypto')>()
  return { ...biblioteca, scrypt: vi.fn(biblioteca.scrypt) }
})

const SENHA = 'girafa azul no telhado'
const AGORA = new Date('2026-03-10T15:00:00.000Z')
const abrirMemoria = async () => conexaoDeTeste()

/** Outro aparelho, com um diário fictício diferente. */
let origem: Conexao
let destino: Conexao

async function novoBanco(prefixo: string) {
  const conexao = conexaoDeTeste()
  await migrar(conexao)
  let ultimo = 0
  return {
    conexao,
    ...criarRepositorios(conexao, { novoId: () => `${prefixo}${++ultimo}`, agora: () => AGORA }),
  }
}

async function diarioDoLeo() {
  const { conexao, perfis, metas, apoios, rascunhos, registros, revisoes } = await novoBanco('leo-')
  const { id } = await perfis.criar({ apelido: 'Léo', anoEscolar: 8, localidade: 'br' })
  await metas.criar(id, { texto: 'Pedir uma pausa', criterio: 'Em 3 de 5 vezes' })
  await metas.arquivar((await metas.criar(id, { texto: 'Participar em grupo' })).id)
  // Criados no mesmo instante: só a ordem no banco diz qual veio antes.
  const roteiro = await apoios.criar(id, { texto: 'Roteiro visual 🗺️' })
  await apoios.criar(id, { texto: 'Tempo extra' })
  await revisoes.responder(roteiro.id, '2026-03-04', 'parte')
  await registros.criar(id, { tipo: 'dia_encurtado', data: '2026-03-02', horasFora: 1.25 })
  await registros.criar(id, { tipo: 'funcionou', data: '2026-03-03', apoioId: roteiro.id })
  const conversa = await registros.criar(id, {
    tipo: 'conversa',
    data: '2026-03-06',
    nota: "Perguntei da prova.\n“Sim”, disseram'; DROP TABLE registro; --",
    papel: 'professor',
    meio: 'whatsapp',
    aguardandoResposta: true,
  })
  await registros.editar(conversa.id, { respondidaEm: '2026-03-07' })
  await rascunhos.guardar(id, { ...novoRascunho('incidente', '2026-03-10'), nota: 'O sinal ' })
  return conexao
}

async function diarioDaBia() {
  const { conexao, perfis, registros } = await novoBanco('bia-')
  const { id } = await perfis.criar({ apelido: 'Bia', anoEscolar: 2, localidade: 'br' })
  await registros.criar(id, { tipo: 'dia_completo', data: '2026-03-09' })
  return conexao
}

const TABELAS = [
  'perfil',
  'meta',
  'apoio',
  'revisao_semanal',
  'registro',
  'registro_versao',
  'rascunho',
]
const retrato = (conexao: Conexao) =>
  Promise.all(TABELAS.map((tabela) => conexao.getAllAsync(`SELECT rowid, * FROM ${tabela}`, [])))

const falha = (motivo: FalhaDaCopia) =>
  expect.objectContaining({ name: 'CopiaInvalida', falha: motivo })

beforeEach(async () => {
  origem = await diarioDoLeo()
  destino = await diarioDaBia()
})

it('leva o diário inteiro para outro aparelho, com versões, ligações e ordem', async () => {
  const arquivo = await criarCopia(origem, SENHA, AGORA)
  const antes = await retrato(destino)

  const copia = await abrirCopia(arquivo, SENHA, abrirMemoria)
  expect(copia).toMatchObject({
    criadaEm: AGORA.toISOString(),
    resumo: { apelido: 'Léo', registros: 3, metas: 2, apoios: 2 },
  })
  // Conferir não troca nada.
  expect(await retrato(destino)).toEqual(antes)

  await trocarDiario(destino, copia)
  expect(await retrato(destino)).toEqual(await retrato(origem))
  expect((await retrato(origem)).every((linhas) => linhas.length > 0)).toBe(true)
  // As chaves estrangeiras continuam ligadas depois da troca.
  await expect(
    destino.runAsync("INSERT INTO meta VALUES ('m', 'nenhum', 'x', NULL, 0, 'x')", []),
  ).rejects.toThrow('FOREIGN KEY')
})

it('restaura em um aparelho que ainda não tem diário', async () => {
  const { conexao: vazio } = await novoBanco('x-')
  expect(await resumirDiario(vazio)).toBeNull()
  const arquivo = await criarCopia(origem, SENHA, AGORA)
  await trocarDiario(vazio, await abrirCopia(arquivo, SENHA, abrirMemoria))
  expect(await retrato(vazio)).toEqual(await retrato(origem))
})

it('o arquivo não mostra o apelido nem o que foi escrito', async () => {
  const arquivo = Buffer.from(await criarCopia(origem, SENHA, AGORA))
  const claro = await lerDiario(origem, AGORA)
  for (const trecho of ['Léo', 'Pedir uma pausa', 'whatsapp', 'registro', 'criadaEm', '2026']) {
    expect(claro).toContain(trecho)
    for (const codificacao of ['utf8', 'utf16le'] as const) {
      expect(arquivo.includes(Buffer.from(trecho, codificacao))).toBe(false)
    }
  }
  expect(arquivo.includes(SENHA)).toBe(false)
})

it('duas cópias iguais saem diferentes', async () => {
  const conteudo = new Uint8Array(64)
  const [a, b] = await Promise.all([fechar(conteudo, SENHA), fechar(conteudo, SENHA)])
  expect(Buffer.from(a).subarray(10, 38)).not.toEqual(Buffer.from(b).subarray(10, 38))
  expect(Buffer.from(a).subarray(42)).not.toEqual(Buffer.from(b).subarray(42))
})

it('a senha com acento abre, venha ele junto ou separado da letra', async () => {
  const arquivo = await fechar(new Uint8Array([1, 2, 3]), 'maçã no telhado'.normalize('NFD'))
  expect([...(await abrir(arquivo, 'maçã no telhado'.normalize('NFC')))]).toEqual([1, 2, 3])
})

describe('uma cópia que não serve', () => {
  let arquivo: Uint8Array
  beforeEach(async () => {
    arquivo = await criarCopia(origem, SENHA, AGORA)
  })

  const recusar = async (copia: Uint8Array, senha: string, motivo: FalhaDaCopia) => {
    const antes = await retrato(destino)
    await expect(abrirCopia(copia, senha, abrirMemoria)).rejects.toEqual(falha(motivo))
    expect(await retrato(destino)).toEqual(antes)
  }
  const mudar = (posicao: number, valor: (byte: number) => number) => {
    const mudado = arquivo.slice()
    mudado[posicao] = valor(mudado.at(posicao)!)
    return mudado
  }

  it.each(['girafa azul no telhadO', 'girafa azul no telhado ', ''])(
    'com a senha errada “%s”',
    (senha) => recusar(arquivo, senha, 'nao-abre'),
  )

  it('cortada em qualquer ponto', async () => {
    for (const tamanho of [7, 10, 41, 42, 43, 200, arquivo.length - 16, arquivo.length - 1]) {
      await recusar(arquivo.slice(0, tamanho), SENHA, 'incompleta')
    }
  })

  it.each([
    ['o custo', 7],
    ['a memória repetida', 9],
    ['o sal', 10],
    ['o vetor', 37],
    ['o começo do conteúdo', 42],
    ['o meio do conteúdo', 300],
  ])('com %s alterado', (_parte, posicao) => {
    const troca = posicao === 7 ? () => 15 : posicao === 9 ? () => 1 : (byte: number) => byte ^ 1
    return recusar(mudar(posicao, troca), SENHA, 'nao-abre')
  })

  it('com o selo alterado', () =>
    recusar(
      mudar(arquivo.length - 1, (byte) => byte ^ 1),
      SENHA,
      'nao-abre',
    ))

  it('com bytes a mais no fim', () => recusar(new Uint8Array([...arquivo, 0]), SENHA, 'danificada'))

  it.each([
    ['memória demais', 7, 30],
    ['memória de menos', 7, 1],
    ['r diferente', 8, 255],
    ['repetições demais', 9, 255],
    ['nenhuma repetição', 9, 0],
  ])('que pede %s, sem gastar tempo com ela', async (_caso, posicao, valor) => {
    vi.mocked(scrypt).mockClear()
    await expect(
      abrir(
        mudar(posicao, () => valor),
        SENHA,
      ),
    ).rejects.toEqual(falha('danificada'))
    expect(scrypt).not.toHaveBeenCalled()

    // O mesmo caminho, com o custo certo, passa pela derivação.
    await abrir(arquivo, SENHA)
    expect(scrypt).toHaveBeenCalledOnce()
  })

  it('feita em um formato futuro', async () => {
    await recusar(
      mudar(6, () => 2),
      SENHA,
      'mais-nova',
    )
    // Um formato novo pode ter um cabeçalho menor que o de hoje.
    await recusar(mudar(6, () => 2).slice(0, 20), SENHA, 'mais-nova')
  })

  it('que é outro arquivo', async () => {
    await recusar(new Uint8Array(), SENHA, 'nao-e-copia')
    await recusar(new TextEncoder().encode('%PDF-1.7 '.repeat(20)), SENHA, 'nao-e-copia')
  })
})

describe('o conteúdo, depois de decifrado', () => {
  type Mudanca = (conteudo: { versao: unknown; criadaEm: unknown; tabelas: any }) => void
  const com = async (mudanca: Mudanca) => {
    const conteudo = JSON.parse(await lerDiario(origem, AGORA))
    mudanca(conteudo)
    return JSON.stringify(conteudo)
  }

  it.each<[string, Mudanca]>([
    ['sem versão', (c) => delete c.versao],
    ['sem data', (c) => delete c.criadaEm],
    ['sem tabelas', (c) => delete c.tabelas],
    ['sem uma tabela', (c) => delete c.tabelas.apoio],
    ['com uma tabela a mais', (c) => (c.tabelas['perfil; DROP TABLE perfil'] = [])],
    ['sem perfil', (c) => TABELAS.forEach((tabela) => (c.tabelas[tabela] = []))],
    ['sem uma coluna', (c) => delete c.tabelas.registro[0].nota],
    ['com uma coluna a mais', (c) => (c.tabelas.registro[0].outra = 'x')],
    ['com um tipo que não existe', (c) => (c.tabelas.registro[0].tipo = 'denuncia')],
    ['com um papel que não existe', (c) => (c.tabelas.registro[2].papel = 'Fulana')],
    ['com uma data que não existe', (c) => (c.tabelas.registro[0].data = '2026-02-30')],
    ['com um registro repetido', (c) => c.tabelas.registro.push(c.tabelas.registro[0])],
    ['com uma ligação quebrada', (c) => (c.tabelas.registro[1].apoio_id = 'nenhum')],
    ['com uma versão ilegível', (c) => (c.tabelas.registro_versao[0].conteudo = '{')],
    [
      'com uma semana que não é segunda',
      (c) => (c.tabelas.revisao_semanal[0].semana = '2026-03-04'),
    ],
    ['com o apelido vazio', (c) => (c.tabelas.perfil[0].apelido = ' ')],
  ])('%s, é recusado sem dizer o que havia nele', async (_caso, mudanca) => {
    await expect(conferirDiario(await com(mudanca), abrirMemoria)).rejects.toEqual(
      falha('danificada'),
    )
  })

  it('que não é JSON é recusado', () =>
    expect(conferirDiario('Léo', abrirMemoria)).rejects.toEqual(falha('danificada')))

  it('de um banco mais novo pede para atualizar o app', async () => {
    const texto = await com((c) => (c.versao = MIGRACOES.length + 1))
    await expect(conferirDiario(texto, abrirMemoria)).rejects.toEqual(falha('mais-nova'))
  })

  it('de um banco mais antigo passa pelas migrações que faltam', async () => {
    const texto = await lerDiario(origem, AGORA)
    const migracoes = [
      ...MIGRACOES,
      "ALTER TABLE meta ADD COLUMN cor TEXT NOT NULL DEFAULT 'azul'; CREATE TABLE nova (id TEXT) STRICT;",
    ]
    const { tabelas } = await conferirDiario(texto, abrirMemoria, migracoes)
    expect(tabelas.meta).toMatchObject([{ cor: 'azul' }, { cor: 'azul' }])
    expect(tabelas.nova).toEqual([])

    const { conexao: atualizado } = await novoBanco('x-')
    await migrar(atualizado, migracoes)
    await trocarDiario(atualizado, await conferirDiario(texto, abrirMemoria, migracoes))
    expect(await atualizado.getAllAsync('SELECT texto, cor FROM meta', [])).toEqual([
      { texto: 'Pedir uma pausa', cor: 'azul' },
      { texto: 'Participar em grupo', cor: 'azul' },
    ])
  })
})

it.each(['DELETE ON registro', 'INSERT ON perfil', 'INSERT ON registro_versao'])(
  'se a troca falhar em %s, o diário atual continua inteiro',
  async (momento) => {
    const antes = await retrato(destino)
    const copia = await conferirDiario(await lerDiario(origem, AGORA), abrirMemoria)
    await destino.execAsync(
      `CREATE TRIGGER falha AFTER ${momento} BEGIN SELECT RAISE(ABORT, 'disco cheio'); END`,
    )
    await expect(trocarDiario(destino, copia)).rejects.toThrow('disco cheio')
    expect(await retrato(destino)).toEqual(antes)

    await destino.execAsync('DROP TRIGGER falha')
    await trocarDiario(destino, copia)
    expect((await resumirDiario(destino))?.apelido).toBe('Léo')
  },
)

it('se a ligação só quebrar no fim, o diário atual continua inteiro', async () => {
  const antes = await retrato(destino)
  const copia = await conferirDiario(await lerDiario(origem, AGORA), abrirMemoria)
  copia.tabelas.perfil = []
  await expect(trocarDiario(destino, copia)).rejects.toThrow('FOREIGN KEY')
  expect(await retrato(destino)).toEqual(antes)
})

it('todas as colunas do banco cabem em JSON', async () => {
  // Um BLOB viraria um objeto, e a falha só apareceria ao restaurar.
  const tipos = await origem.getAllAsync<{ type: string }>(
    `SELECT DISTINCT c.type FROM pragma_table_list t JOIN pragma_table_info(t.name) c
     WHERE t.schema = 'main' AND t.type = 'table' AND t.name NOT LIKE 'sqlite_%'`,
    [],
  )
  expect(tipos.map(({ type }) => type).sort()).toEqual(['INTEGER', 'REAL', 'TEXT'])
})
