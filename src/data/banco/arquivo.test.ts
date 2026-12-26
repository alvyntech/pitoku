import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { expect, it } from 'vitest'

import { estadoPeloInicio, TAMANHO_DO_INICIO } from './arquivo'

it('reconhece um banco SQLite de verdade, sem cifra', () => {
  const pasta = mkdtempSync(join(tmpdir(), 'pitoku-'))
  try {
    const caminho = join(pasta, 'aberto.db')
    const banco = new DatabaseSync(caminho)
    banco.exec('CREATE TABLE exemplo (texto TEXT)')
    banco.close()
    const inicio = readFileSync(caminho).subarray(0, TAMANHO_DO_INICIO)
    expect(estadoPeloInicio(inicio)).toBe('sem-cifra')
  } finally {
    rmSync(pasta, { recursive: true })
  }
})

it('trata bytes que não são do SQLite como cifrados', () => {
  expect(estadoPeloInicio(new Uint8Array(TAMANHO_DO_INICIO).fill(0xa7))).toBe('cifrado')
})

it('não vê diário quando o arquivo falta ou está vazio', () => {
  expect(estadoPeloInicio(null)).toBe('ausente')
  expect(estadoPeloInicio(new Uint8Array())).toBe('ausente')
})
