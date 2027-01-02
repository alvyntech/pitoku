// Gathers the licenses of everything that ships in the app, for the licenses screen. Reads what Metro
// put in the iOS and Android bundles, from the source maps, and what Expo links to the native code.
// Usage: npm run licenses
// CI runs it with --check, which does not write and fails if the list is out of date.
import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const DESTINATION = join(ROOT, 'src/features/about/licenses.json')
const read = (path) => readFileSync(join(ROOT, path), 'utf8')

// Packages published without the license file. The text comes from each repository.
const WITHOUT_FILE = [
  [/^@react-native\//, 'node_modules/react-native/LICENSE'],
  [/^expo-router$/, 'node_modules/expo/LICENSE'],
  [/^react-native-nitro-modules$/, 'scripts/licenses/nitro-modules.txt'],
  [/^react-native-quick-crypto$/, 'scripts/licenses/quick-crypto.txt'],
  [/^standard-navigation$/, 'scripts/licenses/standard-navigation.txt'],
]

// What comes inside a package, or is downloaded by it at build time, and has its own license.
const CIPHER = 'node_modules/react-native-quick-crypto/deps'
const BUNDLED_IN_OTHERS = [
  ['BLAKE3', 'Apache-2.0', read(`${CIPHER}/blake3/LICENSE_A2`)],
  ['fastpbkdf2', 'CC0-1.0', comment(`${CIPHER}/fastpbkdf2/fastpbkdf2.c`, 'fast-pbkdf2')],
  ['Hermes', 'MIT', read('scripts/licenses/hermes.txt')],
  ['Inter', 'OFL-1.1', read('node_modules/@expo-google-fonts/inter/LICENSE_FONT')],
  [
    'Material Symbols',
    'Apache-2.0',
    read('node_modules/@expo-google-fonts/material-symbols/LICENSE_FONT'),
  ],
  ['Montserrat', 'OFL-1.1', read('node_modules/@expo-google-fonts/montserrat/LICENSE_FONT')],
  ['ncrypto', 'MIT', read(`${CIPHER}/ncrypto/LICENSE`)],
  ['OpenSSL', 'Apache-2.0', read('scripts/licenses/openssl.txt')],
  // simdutf includes an excerpt of it.
  [
    'PyTorch',
    'BSD-3-Clause',
    comment(`${CIPHER}/simdutf/include/simdutf/internal/isadetection.h`, 'Adam Paszke'),
  ],
  // Copied inside expo-router, which does not include its license.
  ['React Navigation', 'MIT', read('scripts/licenses/react-navigation.txt')],
  ['simdutf', 'MIT', read(`${CIPHER}/simdutf/LICENSE-MIT`)],
  [
    'SQLCipher',
    'BSD-3-Clause',
    comment('node_modules/expo-sqlite/vendor/sqlcipher/sqlite3.c', 'Copyright (c) 2008'),
  ],
]

/** The code comment that has this excerpt, without the asterisks. */
function comment(path, excerpt) {
  const code = read(path)
  const middle = code.indexOf(excerpt)
  if (middle < 0) throw new Error(`${path} no longer has “${excerpt}”`)
  return code
    .slice(code.lastIndexOf('/*', middle) + 2, code.indexOf('*/', middle))
    .replace(/^[ \t]*\*+/gm, '')
}

/** Lines wrapped at 80 characters would break midway on a phone screen. */
function toParagraphs(text) {
  return text
    .replaceAll('\r', '')
    .split(/\n\s*\n/)
    .map((paragraph) =>
      paragraph
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line && !/^[-=*]+$/.test(line))
        .reduce((joined, line) => {
          const previous = joined.split('\n').at(-1)
          const continues = previous.length > 50 && !/^([-*•]|\(?\w{1,2}[.)] |Copyright)/.test(line)
          return (joined && joined + (continues ? ' ' : '\n') + line) || line
        }, ''),
    )
    .filter(Boolean)
    .join('\n\n')
}

/** The node_modules folders that Metro put in the bundle. */
function fromPackage(folder) {
  const maps = readdirSync(folder, { recursive: true, encoding: 'utf8' }).filter((file) =>
    file.endsWith('.map'),
  )
  for (const platform of ['android', 'ios']) {
    if (!maps.some((map) => map.includes(platform)))
      throw new Error(`The ${platform} source map is missing in ${folder}. Use npm run licenses.`)
  }
  return maps.flatMap((map) =>
    JSON.parse(readFileSync(join(folder, map), 'utf8')).sources.flatMap((source) => {
      const [, path] =
        /^.*?(node_modules\/(?:.*\/node_modules\/)?(?:@[^/]+\/)?[^/]+)/.exec(source) ?? []
      return path ?? []
    }),
  )
}

function native() {
  const resolver = (command, platform) =>
    JSON.parse(
      execFileSync(
        process.execPath,
        [
          join(ROOT, 'node_modules/expo-modules-autolinking/bin/expo-modules-autolinking.js'),
          ...[command, '--platform', platform, '--json'],
        ],
        { cwd: ROOT, encoding: 'utf8' },
      ),
    )
  return ['android', 'ios'].flatMap((platform) => [
    ...resolver('resolve', platform).modules.map(({ packageName }) => packageName),
    ...Object.keys(resolver('react-native-config', platform).dependencies),
  ])
}

function licenseOf(path) {
  const { name, license } = JSON.parse(read(`${path}/package.json`))
  const file = readdirSync(join(ROOT, path)).find((fileName) =>
    /^licen[cs]e(\.(md|txt))?$/i.test(fileName),
  )
  const text = file ? `${path}/${file}` : WITHOUT_FILE.find(([pattern]) => pattern.test(name))?.[1]
  if (!text || !license)
    throw new Error(
      `${name} does not include its license. Add the text to scripts/licenses/ and to WITHOUT_FILE.`,
    )
  return [name, license, read(text)]
}

const [folder, check] = process.argv.slice(2)
if (!folder) throw new Error('Pass the expo export folder. npm run licenses already does that.')

const paths = new Set([
  ...fromPackage(resolve(folder)),
  ...native().map((name) => `node_modules/${name}`),
  // Only the font files ship in the app, and Metro does not see them.
  ...['inter', 'montserrat'].map((font) => `node_modules/@expo-google-fonts/${font}`),
])
const items = new Map()
const texts = []
for (const [name, license, original] of [...[...paths].map(licenseOf), ...BUNDLED_IN_OTHERS]) {
  const text = toParagraphs(original)
  // Two versions of the same package only appear twice if the license changed between them.
  items.set(`${name}\n${text}`, { name, license, text })
}
const sorted = [...items.values()].sort((a, b) =>
  a.name.replace('@', '').localeCompare(b.name.replace('@', ''), 'en', { sensitivity: 'base' }),
)
const libraries = sorted.map(({ name, license, text }) => {
  if (!texts.includes(text)) texts.push(text)
  return { name, license, text: texts.indexOf(text) }
})

const content = `${JSON.stringify({ libraries, texts }, null, 2)}\n`
if (check !== '--check') writeFileSync(DESTINATION, content)
else if (readFileSync(DESTINATION, 'utf8') !== content) {
  console.error('The license list is out of date. Run npm run licenses and commit the file.')
  process.exit(1)
}
console.log(`Licenses: ${libraries.length} items, ${texts.length} texts.`)
