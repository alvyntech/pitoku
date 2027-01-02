// Junta as licenças de tudo o que vai dentro do app, para a tela Licenças. Lê o que o Metro pôs no
// pacote de iOS e de Android, pelo source map, e o que o Expo liga ao código nativo.
// Uso: npm run licencas
// O CI roda com --conferir, que não grava e falha se a lista estiver velha.
import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const RAIZ = fileURLToPath(new URL('..', import.meta.url))
const DESTINO = join(RAIZ, 'src/features/about/licenses.json')
const ler = (caminho) => readFileSync(join(RAIZ, caminho), 'utf8')

// Pacotes publicados sem o arquivo da licença. O texto vem do repositório de cada um.
const SEM_ARQUIVO = [
  [/^@react-native\//, 'node_modules/react-native/LICENSE'],
  [/^expo-router$/, 'node_modules/expo/LICENSE'],
  [/^react-native-nitro-modules$/, 'scripts/licencas/nitro-modules.txt'],
  [/^react-native-quick-crypto$/, 'scripts/licencas/quick-crypto.txt'],
  [/^standard-navigation$/, 'scripts/licencas/standard-navigation.txt'],
]

// O que vem dentro de um pacote, ou é baixado por ele ao compilar, e tem licença própria.
const CIFRA = 'node_modules/react-native-quick-crypto/deps'
const DENTRO_DE_OUTROS = [
  ['BLAKE3', 'Apache-2.0', ler(`${CIFRA}/blake3/LICENSE_A2`)],
  ['fastpbkdf2', 'CC0-1.0', comentario(`${CIFRA}/fastpbkdf2/fastpbkdf2.c`, 'fast-pbkdf2')],
  ['Hermes', 'MIT', ler('scripts/licencas/hermes.txt')],
  ['Inter', 'OFL-1.1', ler('node_modules/@expo-google-fonts/inter/LICENSE_FONT')],
  ['Montserrat', 'OFL-1.1', ler('node_modules/@expo-google-fonts/montserrat/LICENSE_FONT')],
  ['ncrypto', 'MIT', ler(`${CIFRA}/ncrypto/LICENSE`)],
  ['OpenSSL', 'Apache-2.0', ler('scripts/licencas/openssl.txt')],
  // O simdutf traz um trecho dele.
  [
    'PyTorch',
    'BSD-3-Clause',
    comentario(`${CIFRA}/simdutf/include/simdutf/internal/isadetection.h`, 'Adam Paszke'),
  ],
  // Vai copiado dentro do expo-router, que não traz a licença dele.
  ['React Navigation', 'MIT', ler('scripts/licencas/react-navigation.txt')],
  ['simdutf', 'MIT', ler(`${CIFRA}/simdutf/LICENSE-MIT`)],
  [
    'SQLCipher',
    'BSD-3-Clause',
    comentario('node_modules/expo-sqlite/vendor/sqlcipher/sqlite3.c', 'Copyright (c) 2008'),
  ],
]

/** O comentário do código que tem este trecho, sem os asteriscos. */
function comentario(caminho, trecho) {
  const codigo = ler(caminho)
  const meio = codigo.indexOf(trecho)
  if (meio < 0) throw new Error(`${caminho} não tem mais “${trecho}”`)
  return codigo
    .slice(codigo.lastIndexOf('/*', meio) + 2, codigo.indexOf('*/', meio))
    .replace(/^[ \t]*\*+/gm, '')
}

/** As linhas cortadas em 80 letras quebrariam no meio na tela do celular. */
function emParagrafos(texto) {
  return texto
    .replaceAll('\r', '')
    .split(/\n\s*\n/)
    .map((paragrafo) =>
      paragrafo
        .split('\n')
        .map((linha) => linha.trim())
        .filter((linha) => linha && !/^[-=*]+$/.test(linha))
        .reduce((junto, linha) => {
          const antes = junto.split('\n').at(-1)
          const continua = antes.length > 50 && !/^([-*•]|\(?\w{1,2}[.)] |Copyright)/.test(linha)
          return (junto && junto + (continua ? ' ' : '\n') + linha) || linha
        }, ''),
    )
    .filter(Boolean)
    .join('\n\n')
}

/** As pastas em node_modules que o Metro pôs no pacote. */
function doPacote(pasta) {
  const mapas = readdirSync(pasta, { recursive: true, encoding: 'utf8' }).filter((arquivo) =>
    arquivo.endsWith('.map'),
  )
  for (const plataforma of ['android', 'ios']) {
    if (!mapas.some((mapa) => mapa.includes(plataforma)))
      throw new Error(`Falta o source map de ${plataforma} em ${pasta}. Use npm run licencas.`)
  }
  return mapas.flatMap((mapa) =>
    JSON.parse(readFileSync(join(pasta, mapa), 'utf8')).sources.flatMap((fonte) => {
      const [, caminho] =
        /^.*?(node_modules\/(?:.*\/node_modules\/)?(?:@[^/]+\/)?[^/]+)/.exec(fonte) ?? []
      return caminho ?? []
    }),
  )
}

function nativas() {
  const resolver = (comando, plataforma) =>
    JSON.parse(
      execFileSync(
        process.execPath,
        [
          join(RAIZ, 'node_modules/expo-modules-autolinking/bin/expo-modules-autolinking.js'),
          ...[comando, '--platform', plataforma, '--json'],
        ],
        { cwd: RAIZ, encoding: 'utf8' },
      ),
    )
  return ['android', 'ios'].flatMap((plataforma) => [
    ...resolver('resolve', plataforma).modules.map(({ packageName }) => packageName),
    ...Object.keys(resolver('react-native-config', plataforma).dependencies),
  ])
}

function licencaDe(caminho) {
  const { name, license } = JSON.parse(ler(`${caminho}/package.json`))
  const arquivo = readdirSync(join(RAIZ, caminho)).find((nome) =>
    /^licen[cs]e(\.(md|txt))?$/i.test(nome),
  )
  const texto = arquivo
    ? `${caminho}/${arquivo}`
    : SEM_ARQUIVO.find(([pacote]) => pacote.test(name))?.[1]
  if (!texto || !license)
    throw new Error(
      `${name} não traz a licença. Ponha o texto em scripts/licencas/ e em SEM_ARQUIVO.`,
    )
  return [name, license, ler(texto)]
}

const [pasta, conferir] = process.argv.slice(2)
if (!pasta) throw new Error('Diga a pasta do expo export. O npm run licencas já faz isso.')

const caminhos = new Set([
  ...doPacote(resolve(pasta)),
  ...nativas().map((nome) => `node_modules/${nome}`),
  // Só os arquivos das letras vão no app, e o Metro não os vê.
  ...['inter', 'montserrat'].map((letra) => `node_modules/@expo-google-fonts/${letra}`),
])
const itens = new Map()
const textos = []
for (const [nome, licenca, original] of [...[...caminhos].map(licencaDe), ...DENTRO_DE_OUTROS]) {
  const texto = emParagrafos(original)
  // Duas versões do mesmo pacote só aparecem duas vezes se a licença mudou de uma para a outra.
  itens.set(`${nome}\n${texto}`, { name: nome, license: licenca, text: texto })
}
const ordenados = [...itens.values()].sort((a, b) =>
  a.name.replace('@', '').localeCompare(b.name.replace('@', ''), 'en', { sensitivity: 'base' }),
)
const bibliotecas = ordenados.map(({ name: nome, license: licenca, text: texto }) => {
  if (!textos.includes(texto)) textos.push(texto)
  return { name: nome, license: licenca, text: textos.indexOf(texto) }
})

const conteudo = `${JSON.stringify({ libraries: bibliotecas, texts: textos }, null, 2)}\n`
if (conferir !== '--conferir') writeFileSync(DESTINO, conteudo)
else if (readFileSync(DESTINO, 'utf8') !== conteudo) {
  console.error('A lista de licenças está velha. Rode npm run licencas e inclua o arquivo.')
  process.exit(1)
}
console.log(`Licenças: ${bibliotecas.length} itens, ${textos.length} textos.`)
