import { execFileSync } from 'node:child_process'
import {
  cpSync,
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

// Gera os projetos nativos como o build faz, em uma cópia, e lê o resultado. É aqui que aparece um
// app.json sem SQLCipher ou uma atualização do Expo que mude o caminho até o compilador.
const raiz = fileURLToPath(new URL('..', import.meta.url))
const NAO_COPIAR = ['.git', '.claude', '.expo', 'node_modules', 'android', 'ios', 'dist']
let projeto: string
/** O que cada comando respondeu. Eles rodam na preparação: cada um abre um Node, que demora com a máquina ocupada. */
let doExpo: Record<'android' | 'ios', Ligadas>
let doReactNative: LigadasAoReactNative
let versaoLida: string
const ler = (caminho: string) => readFileSync(join(projeto, caminho), 'utf8')

type Ligadas = {
  configuration: { buildFromSource: string[] }
  modules: { projects: { sourceDir: string }[] }[]
}
type LigadasAoReactNative = {
  dependencies: Record<string, { platforms: { android?: { sourceDir: string } | null } }>
}
const ligadas = (comando: 'resolve' | 'react-native-config', plataforma: string) =>
  JSON.parse(
    execFileSync(
      process.execPath,
      [
        join(raiz, 'node_modules/expo-modules-autolinking/bin/expo-modules-autolinking.js'),
        ...[comando, '--platform', plataforma, '--json'],
      ],
      { cwd: projeto, encoding: 'utf8' },
    ),
  )

/** A versão que o expo-constants põe no app. */
function lerVersao() {
  const pasta = mkdtempSync(join(tmpdir(), 'pitoku-config-'))
  try {
    execFileSync(
      process.execPath,
      [join(raiz, 'node_modules/expo-constants/scripts/getAppConfig.js'), projeto, pasta],
      { cwd: projeto, stdio: 'pipe' },
    )
    const { version } = JSON.parse(readFileSync(join(pasta, 'app.config'), 'utf8'))
    return version as string
  } finally {
    rmSync(pasta, { recursive: true, force: true })
  }
}

beforeAll(() => {
  projeto = mkdtempSync(join(tmpdir(), 'pitoku-nativo-'))
  for (const item of readdirSync(raiz)) {
    if (NAO_COPIAR.includes(item)) continue
    cpSync(join(raiz, item), join(projeto, item), { recursive: true })
  }
  symlinkSync(join(raiz, 'node_modules'), join(projeto, 'node_modules'))
  execFileSync(
    process.execPath,
    [join(raiz, 'node_modules/expo/bin/cli'), 'prebuild', '--no-install'],
    { cwd: projeto, env: { ...process.env, CI: '1', EXPO_NO_TELEMETRY: '1' }, stdio: 'pipe' },
  )
  doExpo = { android: ligadas('resolve', 'android'), ios: ligadas('resolve', 'ios') }
  doReactNative = ligadas('react-native-config', 'android')
  versaoLida = lerVersao()
}, 180_000)

afterAll(() => rmSync(projeto, { recursive: true, force: true }))

describe('SQLCipher', () => {
  it('está ligado no Android', () => {
    expect(ler('android/gradle.properties')).toMatch(/^expo\.sqlite\.useSQLCipher=true$/m)
  })

  it('está ligado no iOS', () => {
    expect(JSON.parse(ler('ios/Podfile.properties.json'))).toMatchObject({
      'expo.sqlite.useSQLCipher': 'true',
    })
  })

  // O binário pronto que vem no pacote usa o SQLite comum.
  it.each(['android', 'ios'] as const)(
    'o expo-sqlite é compilado do código em %s',
    (plataforma) => {
      expect(doExpo[plataforma].configuration.buildFromSource).toContain('expo-sqlite')
    },
  )
})

describe('backup do sistema', () => {
  it('fica desligado no Android', () => {
    const manifesto = ler('android/app/src/main/AndroidManifest.xml')
    expect(manifesto).toContain('android:allowBackup="false"')
    expect(manifesto).toContain('android:dataExtractionRules="@xml/regras_de_extracao"')
  })

  it('não leva o banco nem a chave para outro Android', () => {
    const regras = ler('android/app/src/main/res/xml/regras_de_extracao.xml')
    expect(regras).not.toContain('<include')
    for (const secao of ['cloud-backup', 'device-transfer']) {
      const conteudo = regras.split(`<${secao}>`)[1]?.split(`</${secao}>`)[0]
      for (const dominio of ['root', 'file', 'database', 'sharedpref', 'external']) {
        expect(conteudo).toContain(`<exclude domain="${dominio}" path="."/>`)
      }
    }
  })

  it('não leva a pasta do banco no iPhone', () => {
    const inicio = ler('ios/Pitoku/AppDelegate.swift')
    const marcacao = inicio.indexOf('foraDoBackup.isExcludedFromBackup = true')
    expect(marcacao).toBeGreaterThan(-1)
    expect(marcacao).toBeLessThan(inicio.indexOf('let delegate = ReactNativeDelegate()'))
    expect(inicio).toContain('.appendingPathComponent("SQLite", isDirectory: true)')
  })
})

it('não pede para enviar notificações, nem se uma biblioteca pedir', () => {
  expect(ler('android/app/src/main/AndroidManifest.xml')).toMatch(
    /<uses-permission android:name="android\.permission\.POST_NOTIFICATIONS" tools:node="remove"\/>/,
  )
  // No iPhone, a pergunta só existe se algum código chamar. Nada aqui instala um que chame.
  const { dependencies } = JSON.parse(ler('package.json')) as { dependencies: object }
  expect(Object.keys(dependencies).filter((nome) => /notif|push/i.test(nome))).toEqual([])
})

// É a versão que as lojas mostram. A tela Sobre lê a do app.config, que o expo-constants põe no app.
it('a versão do projeto nativo é a mesma que o app lê', () => {
  const { expo } = JSON.parse(ler('app.json')) as { expo: { version: string } }
  expect(versaoLida).toBe(expo.version)
  expect(ler('android/app/build.gradle')).toContain(`versionName "${expo.version}"`)
  expect(ler('ios/Pitoku/Info.plist').replace(/\s+/g, '')).toContain(
    `<key>CFBundleShortVersionString</key><string>${expo.version}</string>`,
  )
})

it('não pede Face ID, que o app não usa', () => {
  expect(ler('ios/Pitoku/Info.plist')).not.toContain('NSFaceIDUsageDescription')
})

// Mudou? Reveja docs/privacidade/bibliotecas.md. Isto lê o projeto gerado e os pacotes ligados a ele.
// As bibliotecas que o Gradle baixa também trazem permissões, que só aparecem no APK ou no AAB.
describe('permissões do Android', () => {
  const pagina = readFileSync(join(raiz, 'docs/privacidade/bibliotecas.md'), 'utf8')
  const explicadas = (titulo: string) => {
    const secao = pagina.split(`\n### ${titulo}\n`)[1]?.split(/\n##+ /)[0] ?? ''
    return [...secao.matchAll(/^\| `([A-Z_]+)`/gm)].map(([, nome]) => nome!)
  }

  it('o projeto e os pacotes pedem só as que a página de bibliotecas explica', () => {
    const pastas = [
      ...doExpo.android.modules.flatMap(({ projects }) =>
        projects.map(({ sourceDir }) => sourceDir),
      ),
      ...Object.values(doReactNative.dependencies).flatMap(
        ({ platforms }) => platforms.android?.sourceDir ?? [],
      ),
    ]
    const manifestos = pastas
      .flatMap((pasta) => ['main', 'release'].map((tipo) => join(pasta, 'src', tipo)))
      .map((pasta) => join(pasta, 'AndroidManifest.xml'))
      .filter((caminho) => existsSync(caminho))
    // Sem isto, uma mudança no autolinking deixaria o teste passar sem ler nenhum pacote.
    expect(manifestos.some((caminho) => caminho.includes('expo-file-system'))).toBe(true)

    const permissoes = [
      ler('android/app/src/main/AndroidManifest.xml'),
      ...manifestos.map((caminho) => readFileSync(caminho, 'utf8')),
    ].flatMap((manifesto) =>
      [...manifesto.matchAll(/<uses-permission[^>]*?android:name="([^"]+)"[^>]*>/g)]
        // As barradas em blockedPermissions aparecem no manifesto só para sair dele.
        .filter(([pedido]) => !pedido.includes('tools:node="remove"'))
        .map(([, nome]) => nome!.replace(/^android\.permission\./, '')),
    )
    expect([...new Set(permissoes)].toSorted()).toEqual(
      explicadas('Do projeto e dos pacotes').toSorted(),
    )
  })

  it('a página explica as de biometria enquanto o cofre trouxer essa biblioteca', () => {
    const gradle = readFileSync(
      join(raiz, 'node_modules/expo-secure-store/android/build.gradle'),
      'utf8',
    )
    const doGradle = explicadas('Das bibliotecas que o Gradle baixa')
    for (const permissao of ['USE_BIOMETRIC', 'USE_FINGERPRINT']) {
      expect(doGradle.includes(permissao)).toBe(gradle.includes('androidx.biometric:biometric:'))
    }
  })
})
