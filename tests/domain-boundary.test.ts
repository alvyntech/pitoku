import { fileURLToPath } from 'node:url'
import { ESLint } from 'eslint'
import { describe, expect, it } from 'vitest'

const root = fileURLToPath(new URL('..', import.meta.url))
const eslint = new ESLint({ cwd: root })

const BOUNDARY_RULES = [
  'no-restricted-imports',
  'import/no-restricted-paths',
  'no-restricted-syntax',
]

async function violations(code: string, file: string) {
  const [result] = await eslint.lintText(code, { filePath: `${root}${file}` })
  if (!result) throw new Error(`ESLint ignored ${file}`)
  const fatal = result.messages.find((message) => message.fatal)
  if (fatal) throw new Error(fatal.message)
  return result.messages.filter(({ ruleId }) => BOUNDARY_RULES.includes(ruleId ?? ''))
}

describe('src/domain/', { timeout: 60_000 }, () => {
  it.each([
    ['React', "import { useState } from 'react'\nuseState()"],
    ['React Native', "import { Platform } from 'react-native'\nPlatform.OS"],
    ['Expo', "import * as SQLite from 'expo-sqlite'\nSQLite.openDatabaseSync('x')"],
    ['package subpath', "import { drizzle } from 'drizzle-orm/expo-sqlite'\ndrizzle()"],
    ['type only', "import type { ReactNode } from 'react'\nexport type X = ReactNode"],
    ['re-export', "export { useState } from 'react'"],
    ['dynamic import', "export const x = () => import('react')"],
    ['require', "export const x = require('react')"],
    ['type through import()', "export type X = import('react').ReactNode"],
    [
      'screens through the alias',
      "import { TodayScreen } from '@/features/today/TodayScreen'\nTodayScreen",
    ],
    [
      'data through the alias',
      "import { openDatabase } from '@/data/database/database'\nopenDatabase",
    ],
    ['relative path', "import { TodayScreen } from '../features/today/TodayScreen'\nTodayScreen"],
  ])('rejects %s', async (_testCase, code) => {
    expect(await violations(code, 'src/domain/example.ts')).not.toEqual([])
  })

  it('rejects JSX', async () => {
    expect(await violations('export const x = <a />', 'src/domain/example.tsx')).not.toEqual([])
  })

  it('accepts the domain itself', async () => {
    const code = "import { a } from './a'\nimport { b } from '@/domain/b'\nexport const x = [a, b]"
    expect(await violations(code, 'src/domain/folder/example.ts')).toEqual([])
  })

  it('accepts Vitest only in tests', async () => {
    const code = "import { it } from 'vitest'\nit('x', () => {})"
    expect(await violations(code, 'src/domain/example.test.ts')).toEqual([])
    expect(await violations(code, 'src/domain/example.ts')).not.toEqual([])
  })

  it('rejects React in tests too', async () => {
    const code = "import { useState } from 'react'\nuseState()"
    expect(await violations(code, 'src/domain/example.test.ts')).not.toEqual([])
  })

  it.each([
    [
      'screens through the alias',
      "import { TodayScreen } from '@/features/today/TodayScreen'\nTodayScreen",
    ],
    [
      'screens through the relative path',
      "import { TodayScreen } from '../features/today/TodayScreen'\nTodayScreen",
    ],
    [
      'data through the alias',
      "import { openDatabase } from '@/data/database/database'\nopenDatabase",
    ],
  ])('rejects %s in tests too', async (_testCase, code) => {
    expect(await violations(code, 'src/domain/example.test.ts')).not.toEqual([])
  })
})

it('does not affect the rest of the code', { timeout: 60_000 }, async () => {
  const code = "import { useState } from 'react'\nuseState()"
  expect(await violations(code, 'src/features/today/example.ts')).toEqual([])
})
