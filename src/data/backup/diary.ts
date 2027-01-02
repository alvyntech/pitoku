import { checkInstant, InvalidBackupError, type DiarySummary } from '@/domain/backup'
import { InvalidDataError } from '@/domain/invalid-data'
import { startOfWeek } from '@/domain/date'
import { prepareProfile, type Profile } from '@/domain/profile'
import { prepareSupport, prepareGoal } from '@/domain/plan'
import { prepareEntry, type EntryData } from '@/domain/entry'
import { emTransacao, type Conexao, type Valor } from '../database/connection'
import { migrar } from '../database/migrate'
import { MIGRACOES } from '../database/migrations'
import { criarRepositorios } from '../repositories'

type Linha = Record<string, Valor>
type Tabelas = Record<string, Linha[]>

/** O que vai cifrado no arquivo, em JSON. */
type Conteudo = {
  /** A versão do banco de onde as tabelas saíram: a posição em MIGRACOES. */
  versao: number
  criadaEm: string
  tabelas: Tabelas
}

/** Um banco vazio que some ao fechar. A cópia é conferida nele, longe do diário guardado. */
export type AbrirMemoria = () => Promise<Conexao & { closeAsync(): Promise<void> }>

/** Uma cópia que já passou por todas as conferências, na versão atual do banco. */
export type DiarioConferido = { criadaEm: string; resumo: DiarySummary; tabelas: Tabelas }

// Os nomes vêm sempre do banco, e nunca do arquivo: eles entram direto no SQL.
async function nomesDasTabelas(conexao: Conexao): Promise<string[]> {
  const linhas = await conexao.getAllAsync<{ name: string }>(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite~_%' ESCAPE '~'",
    [],
  )
  return linhas.map(({ name }) => name)
}

async function nomesDasColunas(conexao: Conexao, tabela: string): Promise<string[]> {
  const linhas = await conexao.getAllAsync<{ name: string }>(`PRAGMA table_info(${tabela})`, [])
  return linhas.map(({ name }) => name)
}

/** Todas as tabelas, sem lista à parte: uma tabela nova entra na cópia sozinha. */
async function lerTabelas(conexao: Conexao): Promise<Tabelas> {
  const tabelas: Tabelas = {}
  for (const tabela of await nomesDasTabelas(conexao)) {
    // A ordem de criação desempata a de alguns itens na tela.
    tabelas[tabela] = await conexao.getAllAsync<Linha>(`SELECT * FROM ${tabela} ORDER BY rowid`, [])
  }
  return tabelas
}

const mesmosNomes = (a: string[], b: string[]) =>
  a.length === b.length && a.every((nome) => b.includes(nome))

/** Tira o que está no banco e põe estas tabelas no lugar. Chame dentro de uma transação. */
async function trocarTabelas(conexao: Conexao, tabelas: Tabelas): Promise<void> {
  const nomes = await nomesDasTabelas(conexao)
  if (!mesmosNomes(nomes, Object.keys(tabelas))) throw new Error('As tabelas não são as do banco')

  // As ligações são conferidas no COMMIT, e não a cada linha. Assim a ordem das tabelas não importa.
  await conexao.execAsync('PRAGMA defer_foreign_keys = ON')
  for (const nome of nomes) await conexao.runAsync(`DELETE FROM ${nome}`, [])
  for (const nome of nomes) {
    const colunas = await nomesDasColunas(conexao, nome)
    const inserir = `INSERT INTO ${nome} (${colunas.join(', ')})
      VALUES (${colunas.map(() => '?').join(', ')})`
    for (const linha of tabelas[nome] ?? []) {
      if (!mesmosNomes(colunas, Object.keys(linha)))
        throw new Error('As colunas não são as do banco')
      await conexao.runAsync(
        inserir,
        colunas.map((coluna) => linha[coluna] ?? null),
      )
    }
  }
}

export async function lerDiario(conexao: Conexao, agora: Date): Promise<string> {
  // Na fila das escritas, para nenhuma mudar uma tabela enquanto a cópia lê a outra.
  const tabelas = await emTransacao(conexao, () => lerTabelas(conexao))
  const conteudo: Conteudo = {
    versao: MIGRACOES.length,
    criadaEm: agora.toISOString(),
    tabelas,
  }
  return JSON.stringify(conteudo)
}

/** O diário que está no banco. Nulo se ainda não há perfil. */
export async function resumirDiario(conexao: Conexao): Promise<DiarySummary | null> {
  return conexao.getFirstAsync<DiarySummary>(
    `SELECT apelido AS nickname,
       (SELECT count(*) FROM registro) AS entries,
       (SELECT count(*) FROM meta) AS goals,
       (SELECT count(*) FROM apoio) AS supports
     FROM perfil ORDER BY criado_em, rowid LIMIT 1`,
    [],
  )
}

/** O SQLite já conferiu tipos, códigos e ligações. Aqui passam as regras que só o domínio conhece. */
async function conferirRegras(conexao: Conexao): Promise<void> {
  const { metas, apoios, registros } = criarRepositorios(conexao, {
    novoId: () => '',
    agora: () => new Date(0),
  })
  const perfis = await conexao.getAllAsync<Profile>(
    'SELECT id, apelido AS nickname, ano_escolar AS grade, localidade AS region FROM perfil',
    [],
  )
  for (const perfil of perfis) {
    prepareProfile(perfil)
    for (const meta of await metas.listar(perfil.id)) prepareGoal(meta)
    for (const apoio of await apoios.listar(perfil.id)) prepareSupport(apoio)
    for (const registro of await registros.listar(perfil.id)) prepareEntry(registro)
  }
  const versoes = await conexao.getAllAsync<{ conteudo: string }>(
    'SELECT conteudo FROM registro_versao',
    [],
  )
  for (const { conteudo } of versoes) prepareEntry(JSON.parse(conteudo) as EntryData)
  const semanas = await conexao.getAllAsync<{ semana: string }>(
    'SELECT DISTINCT semana FROM revisao_semanal',
    [],
  )
  for (const { semana } of semanas) {
    if (startOfWeek(semana) !== semana) throw new InvalidDataError('semana')
  }
}

function lerConteudo(texto: string, versaoAtual: number): Conteudo {
  const { versao, criadaEm, tabelas } = JSON.parse(texto) as Conteudo
  if (!Number.isInteger(versao) || versao < 1) throw new InvalidDataError('versao')
  if (versao > versaoAtual) throw new InvalidBackupError('newer')
  return { versao, criadaEm: checkInstant(criadaEm, 'criadaEm'), tabelas }
}

/**
 * Monta o diário da cópia em um banco à parte, na versão em que ele foi guardado, e aplica nele as
 * migrações que faltam. Uma cópia antiga passa pelo mesmo caminho que o banco de quem atualiza o app.
 */
export async function conferirDiario(
  texto: string,
  abrirMemoria: AbrirMemoria,
  migracoes: readonly string[] = MIGRACOES,
): Promise<DiarioConferido> {
  const memoria = await abrirMemoria()
  try {
    const { versao, criadaEm, tabelas } = lerConteudo(texto, migracoes.length)
    await migrar(memoria, migracoes.slice(0, versao))
    await emTransacao(memoria, () => trocarTabelas(memoria, tabelas))
    await migrar(memoria, migracoes)
    await conferirRegras(memoria)
    const resumo = await resumirDiario(memoria)
    if (!resumo) throw new InvalidDataError('perfil')
    return { criadaEm, resumo, tabelas: await lerTabelas(memoria) }
  } catch (erro) {
    // O erro original não segue adiante: ele pode trazer um trecho do diário.
    throw erro instanceof InvalidBackupError ? erro : new InvalidBackupError('damaged')
  } finally {
    await memoria.closeAsync().catch(() => undefined)
  }
}

/** Troca o diário inteiro em uma transação. Se algo falhar, o que estava guardado continua igual. */
export function trocarDiario(conexao: Conexao, { tabelas }: DiarioConferido): Promise<void> {
  return emTransacao(conexao, () => trocarTabelas(conexao, tabelas))
}
