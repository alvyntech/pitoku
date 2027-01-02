import { expect, it } from 'vitest'

import { inTransaction, type Connection } from './connection'
import { testConnection } from './test-connection'

async function withTable() {
  const connection = testConnection()
  await connection.execAsync('CREATE TABLE example (text TEXT)')
  return connection
}

const save = (connection: Connection, text: string) =>
  connection.runAsync('INSERT INTO example VALUES (?)', [text])

const texts = async (connection: Connection) =>
  (await connection.getAllAsync<{ text: string }>('SELECT text FROM example', [])).map(
    ({ text }) => text,
  )

it('undoes everything when one part fails, and reports the first error', async () => {
  const connection = await withTable()
  await expect(
    inTransaction(connection, async () => {
      await save(connection, 'a')
      throw new Error('failed halfway')
    }),
  ).rejects.toThrow('failed halfway')
  expect(await texts(connection)).toEqual([])
})

it('simultaneous writes do not mix: the one that fails does not take the other with it', async () => {
  const connection = await withTable()
  const [failure, right] = await Promise.allSettled([
    inTransaction(connection, async () => {
      await save(connection, 'a')
      await save(connection, 'b')
      throw new Error('failed halfway')
    }),
    inTransaction(connection, () => save(connection, 'c')),
  ])
  expect(failure.status).toBe('rejected')
  expect(right.status).toBe('fulfilled')
  expect(await texts(connection)).toEqual(['c'])
})
