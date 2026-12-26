import { fileURLToPath } from 'node:url'
import { ESLint } from 'eslint'
import { describe, expect, it } from 'vitest'

const raiz = fileURLToPath(new URL('..', import.meta.url))
const eslint = new ESLint({ cwd: raiz })

const REGRAS_DA_FRONTEIRA = [
  'no-restricted-imports',
  'import/no-restricted-paths',
  'no-restricted-syntax',
]

async function violacoes(codigo: string, arquivo: string) {
  const [resultado] = await eslint.lintText(codigo, { filePath: `${raiz}${arquivo}` })
  if (!resultado) throw new Error(`O ESLint ignorou ${arquivo}`)
  const fatal = resultado.messages.find((mensagem) => mensagem.fatal)
  if (fatal) throw new Error(fatal.message)
  return resultado.messages.filter(({ ruleId }) => REGRAS_DA_FRONTEIRA.includes(ruleId ?? ''))
}

describe('src/domain/', { timeout: 60_000 }, () => {
  it.each([
    ['React', "import { useState } from 'react'\nuseState()"],
    ['React Native', "import { Platform } from 'react-native'\nPlatform.OS"],
    ['Expo', "import * as SQLite from 'expo-sqlite'\nSQLite.openDatabaseSync('x')"],
    ['subcaminho de pacote', "import { drizzle } from 'drizzle-orm/expo-sqlite'\ndrizzle()"],
    ['só o tipo', "import type { ReactNode } from 'react'\nexport type X = ReactNode"],
    ['reexportação', "export { useState } from 'react'"],
    ['import dinâmico', "export const x = () => import('react')"],
    ['require', "export const x = require('react')"],
    ['tipo por import()', "export type X = import('react').ReactNode"],
    [
      'telas pelo atalho',
      "import { TelaInicial } from '@/features/inicio/TelaInicial'\nTelaInicial",
    ],
    ['dados pelo atalho', "import { banco } from '@/data/banco'\nbanco"],
    [
      'caminho relativo',
      "import { TelaInicial } from '../features/inicio/TelaInicial'\nTelaInicial",
    ],
  ])('recusa %s', async (_caso, codigo) => {
    expect(await violacoes(codigo, 'src/domain/exemplo.ts')).not.toEqual([])
  })

  it('recusa JSX', async () => {
    expect(await violacoes('export const x = <a />', 'src/domain/exemplo.tsx')).not.toEqual([])
  })

  it('aceita o próprio domínio', async () => {
    const codigo =
      "import { a } from './a'\nimport { b } from '@/domain/b'\nexport const x = [a, b]"
    expect(await violacoes(codigo, 'src/domain/pasta/exemplo.ts')).toEqual([])
  })

  it('aceita o Vitest só nos testes', async () => {
    const codigo = "import { it } from 'vitest'\nit('x', () => {})"
    expect(await violacoes(codigo, 'src/domain/exemplo.test.ts')).toEqual([])
    expect(await violacoes(codigo, 'src/domain/exemplo.ts')).not.toEqual([])
  })

  it('recusa o React também nos testes', async () => {
    const codigo = "import { useState } from 'react'\nuseState()"
    expect(await violacoes(codigo, 'src/domain/exemplo.test.ts')).not.toEqual([])
  })

  it.each([
    [
      'telas pelo atalho',
      "import { TelaInicial } from '@/features/inicio/TelaInicial'\nTelaInicial",
    ],
    [
      'telas pelo caminho relativo',
      "import { TelaInicial } from '../features/inicio/TelaInicial'\nTelaInicial",
    ],
    ['dados pelo atalho', "import { banco } from '@/data/banco'\nbanco"],
  ])('recusa %s também nos testes', async (_caso, codigo) => {
    expect(await violacoes(codigo, 'src/domain/exemplo.test.ts')).not.toEqual([])
  })
})

it('não atinge o resto do código', { timeout: 60_000 }, async () => {
  const codigo = "import { useState } from 'react'\nuseState()"
  expect(await violacoes(codigo, 'src/features/inicio/exemplo.ts')).toEqual([])
})
