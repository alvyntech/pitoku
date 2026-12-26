import { execFileSync } from 'node:child_process'
import { cpSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

// Gera os projetos nativos como o build faz, em uma cópia, e lê o resultado. É aqui que aparece um
// app.json sem SQLCipher ou uma atualização do Expo que mude o caminho até o compilador.
const raiz = fileURLToPath(new URL('..', import.meta.url))
const NAO_COPIAR = ['.git', '.claude', '.expo', 'node_modules', 'android', 'ios', 'dist']
let projeto: string
const ler = (caminho: string) => readFileSync(join(projeto, caminho), 'utf8')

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
  it.each(['android', 'ios'])('o expo-sqlite é compilado do código em %s', (plataforma) => {
    const saida = execFileSync(
      process.execPath,
      [
        join(raiz, 'node_modules/expo-modules-autolinking/bin/expo-modules-autolinking.js'),
        ...['resolve', '--platform', plataforma, '--json'],
      ],
      { cwd: projeto, encoding: 'utf8' },
    )
    expect(JSON.parse(saida).configuration.buildFromSource).toContain('expo-sqlite')
  })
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

it('não pede Face ID, que o app não usa', () => {
  expect(ler('ios/Pitoku/Info.plist')).not.toContain('NSFaceIDUsageDescription')
})

// Um pacote novo pode trazer uma permissão sozinho. Mudou? Reveja docs/privacidade/bibliotecas.md.
it('o Android declara só as permissões que a página de bibliotecas explica', () => {
  const manifesto = ler('android/app/src/main/AndroidManifest.xml')
  const permissoes = [...manifesto.matchAll(/android\.permission\.(\w+)/g)].map(([, nome]) => nome)
  const pagina = readFileSync(join(raiz, 'docs/privacidade/bibliotecas.md'), 'utf8')
  const explicadas = [...pagina.matchAll(/^\| `([A-Z_]+)`/gm)].map(([, nome]) => nome)
  expect(permissoes.toSorted()).toEqual(explicadas.toSorted())
})
