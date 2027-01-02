import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'

const root = fileURLToPath(new URL('..', import.meta.url))
const config = createRequire(import.meta.url)('../metro.config.js') as {
  resolver: { blockList: RegExp[] }
}

const ignores = (file: string) =>
  config.resolver.blockList.some((pattern) => pattern.test(root + file))

it.each(['.claude/worktrees/outro/package.json', 'docs/prototype/src/telas.js', 'site/index.html'])(
  'Metro ignores %s',
  (file) => expect(ignores(file)).toBe(true),
)

// Would fail inside .claude/worktrees if the pattern were not anchored to the project root.
it.each([
  'app/(tabs)/index.tsx',
  'src/features/today/TodayScreen.tsx',
  'node_modules/expo/package.json',
])('Metro reads %s', (file) => expect(ignores(file)).toBe(false))
