// Junta as licenças de tudo o que vai dentro do app, para a tela Licenças. Lê o que o Metro pôs no
// pacote de iOS e de Android, pelo source map, e o que o Expo liga ao código nativo.
// Uso: npm run licenses
// O CI roda com --check, que não grava e falha se a lista estiver velha.
import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const DESTINATION = join(ROOT, 'src/features/about/licenses.json')
const read = (path) => readFileSync(join(ROOT, path), 'utf8')

// Pacotes publicados sem o arquivo da licença. O texto vem do repositório de cada um.
const WITHOUT_FILE = [
  [/^@react-native\//, 'node_modules/react-native/LICENSE'],
  [/^expo-router$/, 'node_modules/expo/LICENSE'],
  [/^react-native-nitro-modules$/, 'scripts/licenses/nitro-modules.txt'],
  [/^react-native-quick-crypto$/, 'scripts/licenses/quick-crypto.txt'],
  [/^standard-navigation$/, 'scripts/licenses/standard-navigation.txt'],
]

// O que vem dentro de um pacote, ou é baixado por ele ao compilar, e tem licença própria.
const CIPHER = 'node_modules/react-native-quick-crypto/deps'
const BUNDLED_IN_OTHERS = [
  ['BLAKE3', 'Apache-2.0', read(`${CIPHER}/blake3/LICENSE_A2`)],
  ['fastpbkdf2', 'CC0-1.0', comment(`${CIPHER}/fastpbkdf2/fastpbkdf2.c`, 'fast-pbkdf2')],
  ['Hermes', 'MIT', read('scripts/licenses/hermes.txt')],
  ['Inter', 'OFL-1.1', read('node_modules/@expo-google-fonts/inter/LICENSE_FONT')],
  ['Montserrat', 'OFL-1.1', read('node_modules/@expo-google-fonts/montserrat/LICENSE_FONT')],
  ['ncrypto', 'MIT', read(`${CIPHER}/ncrypto/LICENSE`)],
  ['OpenSSL', 'Apache-2.0', read('scripts/licenses/openssl.txt')],
  // O simdutf traz um trecho dele.
  [
    'PyTorch',
    'BSD-3-Clause',
    comment(`${CIPHER}/simdutf/include/simdutf/internal/isadetection.h`, 'Adam Paszke'),
  ],
  // Vai copiado dentro do expo-router, que não traz a licença dele.
  ['React Navigation', 'MIT', read('scripts/licenses/react-navigation.txt')],
  ['simdutf', 'MIT', read(`${CIPHER}/simdutf/LICENSE-MIT`)],
  [
    'SQLCipher',
    'BSD-3-Clause',
    comment('node_modules/expo-sqlite/vendor/sqlcipher/sqlite3.c', 'Copyright (c) 2008'),
  ],
]

/** O comentário do código que tem este trecho, sem os asteriscos. */
function comment(path, excerpt) {
  const code = read(path)
  const middle = code.indexOf(excerpt)
  if (middle < 0) throw new Error(`${path} não tem mais “${excerpt}”`)
  return code
    .slice(code.lastIndexOf('/*', middle) + 2, code.indexOf('*/', middle))
    .replace(/^[ \t]*\*+/gm, '')
}

/** As linhas cortadas em 80 letras quebrariam no meio na tela do celular. */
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

/** As pastas em node_modules que o Metro pôs no pacote. */
function fromPackage(folder) {
  const maps = readdirSync(folder, { recursive: true, encoding: 'utf8' }).filter((file) =>
    file.endsWith('.map'),
  )
  for (const platform of ['android', 'ios']) {
    if (!maps.some((map) => map.includes(platform)))
      throw new Error(`Falta o source map de ${platform} em ${folder}. Use npm run licenses.`)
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
      `${name} não traz a licença. Ponha o texto em scripts/licenses/ e em WITHOUT_FILE.`,
    )
  return [name, license, read(text)]
}

const [folder, check] = process.argv.slice(2)
if (!folder) throw new Error('Diga a pasta do expo export. O npm run licenses já faz isso.')

const paths = new Set([
  ...fromPackage(resolve(folder)),
  ...native().map((name) => `node_modules/${name}`),
  // Só os arquivos das letras vão no app, e o Metro não os vê.
  ...['inter', 'montserrat'].map((font) => `node_modules/@expo-google-fonts/${font}`),
])
const items = new Map()
const texts = []
for (const [name, license, original] of [...[...paths].map(licenseOf), ...BUNDLED_IN_OTHERS]) {
  const text = toParagraphs(original)
  // Duas versões do mesmo pacote só aparecem duas vezes se a licença mudou de uma para a outra.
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
  console.error('A lista de licenças está velha. Rode npm run licenses e inclua o arquivo.')
  process.exit(1)
}
console.log(`Licenças: ${libraries.length} itens, ${texts.length} textos.`)
