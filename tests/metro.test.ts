import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'

const raiz = fileURLToPath(new URL('..', import.meta.url))
const config = createRequire(import.meta.url)('../metro.config.js') as {
  resolver: { blockList: RegExp[] }
}

const ignora = (arquivo: string) =>
  config.resolver.blockList.some((expressao) => expressao.test(raiz + arquivo))

it.each(['.claude/worktrees/outro/package.json', 'docs/prototype/src/telas.js', 'site/index.html'])(
  'o Metro ignora %s',
  (arquivo) => expect(ignora(arquivo)).toBe(true),
)

// Falharia dentro de .claude/worktrees se a expressão não começasse na raiz do projeto.
it.each([
  'app/(abas)/index.tsx',
  'src/features/today/TodayScreen.tsx',
  'node_modules/expo/package.json',
])('o Metro lê %s', (arquivo) => expect(ignora(arquivo)).toBe(false))
