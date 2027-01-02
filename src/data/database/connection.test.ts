import { expect, it } from 'vitest'

import { emTransacao, type Conexao } from './connection'
import { conexaoDeTeste } from './test-connection'

async function comTabela() {
  const conexao = conexaoDeTeste()
  await conexao.execAsync('CREATE TABLE exemplo (texto TEXT)')
  return conexao
}

const guardar = (conexao: Conexao, texto: string) =>
  conexao.runAsync('INSERT INTO exemplo VALUES (?)', [texto])

const textos = async (conexao: Conexao) =>
  (await conexao.getAllAsync<{ texto: string }>('SELECT texto FROM exemplo', [])).map(
    ({ texto }) => texto,
  )

it('desfaz tudo quando uma parte falha, e avisa com o primeiro erro', async () => {
  const conexao = await comTabela()
  await expect(
    emTransacao(conexao, async () => {
      await guardar(conexao, 'a')
      throw new Error('falhou no meio')
    }),
  ).rejects.toThrow('falhou no meio')
  expect(await textos(conexao)).toEqual([])
})

it('escritas ao mesmo tempo não se misturam: a que falha não leva a outra junto', async () => {
  const conexao = await comTabela()
  const [falha, certa] = await Promise.allSettled([
    emTransacao(conexao, async () => {
      await guardar(conexao, 'a')
      await guardar(conexao, 'b')
      throw new Error('falhou no meio')
    }),
    emTransacao(conexao, () => guardar(conexao, 'c')),
  ])
  expect(falha.status).toBe('rejected')
  expect(certa.status).toBe('fulfilled')
  expect(await textos(conexao)).toEqual(['c'])
})
