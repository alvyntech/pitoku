import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { expect, it } from 'vitest'

import { stateFromHead, HEAD_SIZE } from './file'

it('recognizes a real SQLite database, without encryption', () => {
  const folder = mkdtempSync(join(tmpdir(), 'pitoku-'))
  try {
    const path = join(folder, 'aberto.db')
    const database = new DatabaseSync(path)
    database.exec('CREATE TABLE example (text TEXT)')
    database.close()
    const head = readFileSync(path).subarray(0, HEAD_SIZE)
    expect(stateFromHead(head)).toBe('unencrypted')
  } finally {
    rmSync(folder, { recursive: true })
  }
})

it('treats bytes that are not from SQLite as encrypted', () => {
  expect(stateFromHead(new Uint8Array(HEAD_SIZE).fill(0xa7))).toBe('encrypted')
})

it('sees no diary when the file is missing or empty', () => {
  expect(stateFromHead(null)).toBe('missing')
  expect(stateFromHead(new Uint8Array())).toBe('missing')
})
