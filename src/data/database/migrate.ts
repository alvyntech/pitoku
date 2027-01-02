import { emTransacao, type Conexao } from './connection'
import { MIGRACOES } from './migrations'

/**
 * Leva o banco até a versão deste app. A versão fica em `PRAGMA user_version`, e cada migração entra
 * inteira ou não entra. Um banco feito por um app mais novo volta sem mudança nenhuma.
 */
export async function migrar(
  conexao: Conexao,
  migracoes: readonly string[] = MIGRACOES,
): Promise<'pronto' | 'mais-novo'> {
  const versao = await lerPragma(conexao, 'user_version')
  if (versao > migracoes.length) return 'mais-novo'

  // Com as chaves estrangeiras ligadas, refazer uma tabela apagaria em cascata o que aponta para ela.
  // Dentro da transação este PRAGMA não tem efeito, por isso vem antes.
  await conexao.execAsync('PRAGMA foreign_keys = OFF')
  for (const [indice, sql] of migracoes.entries()) {
    if (indice < versao) continue
    await emTransacao(conexao, async () => {
      await conexao.execAsync(sql)
      if (await conexao.getFirstAsync('PRAGMA foreign_key_check', [])) {
        throw new Error(`A migração ${indice + 1} deixou uma linha apontando para nada`)
      }
      await conexao.execAsync(`PRAGMA user_version = ${indice + 1}`)
    })
  }

  await conexao.execAsync('PRAGMA foreign_keys = ON')
  if ((await lerPragma(conexao, 'foreign_keys')) !== 1) {
    throw new Error('O SQLite não ligou as chaves estrangeiras')
  }
  return 'pronto'
}

async function lerPragma(conexao: Conexao, nome: 'user_version' | 'foreign_keys'): Promise<number> {
  const linha = await conexao.getFirstAsync<Record<string, number>>(`PRAGMA ${nome}`, [])
  const valor = linha?.[nome]
  if (valor === undefined) throw new Error(`O SQLite não respondeu a ${nome}`)
  return valor
}
