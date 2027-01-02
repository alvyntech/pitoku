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
import plist from '@expo/plist'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

// Generates the native projects as the build does, in a copy, and reads the result. This is what catches
// an app.json without SQLCipher or an Expo update that changes the path to the compiler.
const root = fileURLToPath(new URL('..', import.meta.url))
const DO_NOT_COPY = ['.git', '.claude', '.expo', 'node_modules', 'android', 'ios', 'dist']
let project: string
/** The same project, generated with the environment of a store build. iOS only. */
let storeProject: string
/** What each command answered. They run in the setup: each one starts Node, which is slow on a busy machine. */
let fromExpo: Record<'android' | 'ios', Linked>
let fromReactNative: Record<'android' | 'ios', LinkedToReactNative>
let loadedVersion: string
const read = (path: string) => readFileSync(join(project, path), 'utf8')

type Linked = {
  configuration: { buildFromSource: string[] }
  modules: { packageName: string; projects: { sourceDir: string }[] }[]
}
type LinkedToReactNative = {
  dependencies: Record<string, { platforms: { android?: { sourceDir: string } | null } }>
}
const linked = (command: 'resolve' | 'react-native-config', platform: string) =>
  JSON.parse(
    execFileSync(
      process.execPath,
      [
        join(root, 'node_modules/expo-modules-autolinking/bin/expo-modules-autolinking.js'),
        ...[command, '--platform', platform, '--json'],
      ],
      { cwd: project, encoding: 'utf8' },
    ),
  )

/** The version that expo-constants puts in the app. */
function readVersion() {
  const folder = mkdtempSync(join(tmpdir(), 'pitoku-config-'))
  try {
    execFileSync(
      process.execPath,
      [join(root, 'node_modules/expo-constants/scripts/getAppConfig.js'), project, folder],
      { cwd: project, stdio: 'pipe' },
    )
    const { version } = JSON.parse(readFileSync(join(folder, 'app.config'), 'utf8'))
    return version as string
  } finally {
    rmSync(folder, { recursive: true, force: true })
  }
}

const { build: profiles } = JSON.parse(readFileSync(join(root, 'eas.json'), 'utf8')) as {
  build: Record<
    'preview' | 'production',
    { developmentClient?: boolean; env?: Record<string, string>; ios?: { image?: string } }
  >
}

function generate(platform: 'all' | 'ios', env: Record<string, string> = {}) {
  const folder = mkdtempSync(join(tmpdir(), 'pitoku-native-'))
  for (const item of readdirSync(root)) {
    if (DO_NOT_COPY.includes(item)) continue
    cpSync(join(root, item), join(folder, item), { recursive: true })
  }
  symlinkSync(join(root, 'node_modules'), join(folder, 'node_modules'))
  execFileSync(
    process.execPath,
    [
      join(root, 'node_modules/expo/bin/cli'),
      ...['prebuild', '--no-install', '--platform', platform],
    ],
    {
      cwd: folder,
      env: { ...process.env, CI: '1', EXPO_NO_TELEMETRY: '1', PITOKU_STORE_BUILD: '', ...env },
      stdio: 'pipe',
    },
  )
  return folder
}

beforeAll(() => {
  project = generate('all')
  storeProject = generate('ios', profiles.production.env)
  fromExpo = { android: linked('resolve', 'android'), ios: linked('resolve', 'ios') }
  fromReactNative = {
    android: linked('react-native-config', 'android'),
    ios: linked('react-native-config', 'ios'),
  }
  loadedVersion = readVersion()
}, 180_000)

afterAll(() => {
  for (const folder of [project, storeProject]) {
    // Empty when the setup failed before it.
    if (folder) rmSync(folder, { recursive: true, force: true })
  }
})

describe('SQLCipher', () => {
  it('is turned on for Android', () => {
    expect(read('android/gradle.properties')).toMatch(/^expo\.sqlite\.useSQLCipher=true$/m)
  })

  it('is turned on for iOS', () => {
    expect(JSON.parse(read('ios/Podfile.properties.json'))).toMatchObject({
      'expo.sqlite.useSQLCipher': 'true',
    })
  })

  // The prebuilt binary in the package uses plain SQLite.
  it.each(['android', 'ios'] as const)('expo-sqlite is built from source on %s', (platform) => {
    expect(fromExpo[platform].configuration.buildFromSource).toContain('expo-sqlite')
  })
})

describe('system backup', () => {
  it('is turned off on Android', () => {
    const manifest = read('android/app/src/main/AndroidManifest.xml')
    expect(manifest).toContain('android:allowBackup="false"')
    expect(manifest).toContain('android:dataExtractionRules="@xml/data_extraction_rules"')
  })

  it('does not take the database or the key to another Android device', () => {
    const rules = read('android/app/src/main/res/xml/data_extraction_rules.xml')
    expect(rules).not.toContain('<include')
    for (const section of ['cloud-backup', 'device-transfer']) {
      const content = rules.split(`<${section}>`)[1]?.split(`</${section}>`)[0]
      for (const domain of ['root', 'file', 'database', 'sharedpref', 'external']) {
        expect(content).toContain(`<exclude domain="${domain}" path="."/>`)
      }
    }
  })

  it('does not take the database folder on iPhone', () => {
    const appDelegate = read('ios/Pitoku/AppDelegate.swift')
    const mark = appDelegate.indexOf('resourceValues.isExcludedFromBackup = true')
    expect(mark).toBeGreaterThan(-1)
    expect(mark).toBeLessThan(appDelegate.indexOf('let delegate = ReactNativeDelegate()'))
    expect(appDelegate).toContain('.appendingPathComponent("SQLite", isDirectory: true)')
  })
})

it('does not ask to send notifications, even if a library asks', () => {
  expect(read('android/app/src/main/AndroidManifest.xml')).toMatch(
    /<uses-permission android:name="android\.permission\.POST_NOTIFICATIONS" tools:node="remove"\/>/,
  )
  // On iPhone, the prompt only exists if some code calls it. Nothing installed here does.
  const { dependencies } = JSON.parse(read('package.json')) as { dependencies: object }
  expect(Object.keys(dependencies).filter((name) => /notif|push/i.test(name))).toEqual([])
})

// This is the version the stores show. The About screen reads the one in app.config, which expo-constants
// puts in the app.
it('the version of the native project is the same that the app reads', () => {
  const { expo } = JSON.parse(read('app.json')) as { expo: { version: string } }
  expect(loadedVersion).toBe(expo.version)
  expect(read('android/app/build.gradle')).toContain(`versionName "${expo.version}"`)
  expect(read('ios/Pitoku/Info.plist').replace(/\s+/g, '')).toContain(
    `<key>CFBundleShortVersionString</key><string>${expo.version}</string>`,
  )
})

it('does not ask for Face ID, which the app does not use', () => {
  expect(read('ios/Pitoku/Info.plist')).not.toContain('NSFaceIDUsageDescription')
})

describe('App Store declarations', () => {
  type PrivacyManifest = {
    NSPrivacyAccessedAPITypes?: {
      NSPrivacyAccessedAPIType: string
      NSPrivacyAccessedAPITypeReasons: string[]
    }[]
  }
  const reasonsIn = (path: string) =>
    (plist.parse(readFileSync(path, 'utf8')) as PrivacyManifest).NSPrivacyAccessedAPITypes?.flatMap(
      (api) =>
        api.NSPrivacyAccessedAPITypeReasons.map(
          (reason) => `${api.NSPrivacyAccessedAPIType} ${reason}`,
        ),
    ) ?? []

  // Without the key, App Store Connect asks at every upload. Before changing the answer, read
  // "Criptografia" in docs/drafts/05-fichas-das-lojas.md.
  it('answers the encryption question', () => {
    expect(plist.parse(read('ios/Pitoku/Info.plist'))).toHaveProperty(
      'ITSAppUsesNonExemptEncryption',
      false,
    )
  })

  // Apple does not read the manifest of every static library, so the app repeats their reasons.
  // Failed? Update app.json and docs/privacidade/bibliotecas.md together.
  it('the app manifest has the reasons of every linked library', () => {
    const packages = new Set([
      'react-native',
      ...fromExpo.ios.modules.map(({ packageName }) => packageName),
      ...Object.keys(fromReactNative.ios.dependencies),
    ])
    const manifests = [...packages]
      .map((name) => join(root, 'node_modules', name))
      .flatMap((folder) =>
        readdirSync(folder, { recursive: true, encoding: 'utf8' })
          .filter((path) => path.endsWith('.xcprivacy'))
          .map((path) => join(folder, path)),
      )
    // Without this, a change in autolinking would let the test pass without reading any package.
    expect(manifests.some((path) => path.includes('expo-file-system'))).toBe(true)

    expect(reasonsIn(join(project, 'ios/Pitoku/PrivacyInfo.xcprivacy'))).toEqual(
      expect.arrayContaining(manifests.flatMap(reasonsIn)),
    )
  })

  it('the app manifest goes in the app', () => {
    expect(read('ios/Pitoku.xcodeproj/project.pbxproj')).toContain(
      'PrivacyInfo.xcprivacy in Resources',
    )
  })
})

describe('store build', () => {
  const DEVELOPMENT_ONLY = [
    'NSLocalNetworkUsageDescription',
    'NSBonjourServices',
    'NSAllowsLocalNetworking',
    'exp+pitoku',
  ]
  const developmentKeysIn = (folder: string) => {
    const infoPlist = readFileSync(join(folder, 'ios/Pitoku/Info.plist'), 'utf8')
    return DEVELOPMENT_ONLY.filter((key) => infoPlist.includes(key))
  }

  it('has none of the development keys, and the development build keeps them all', () => {
    expect(developmentKeysIn(storeProject)).toEqual([])
    expect(developmentKeysIn(project)).toEqual(DEVELOPMENT_ONLY)
  })

  it('keeps the address of the app and the block on plain HTTP', () => {
    const infoPlist = plist.parse(readFileSync(join(storeProject, 'ios/Pitoku/Info.plist'), 'utf8'))
    expect(infoPlist).toMatchObject({
      CFBundleURLTypes: [{ CFBundleURLSchemes: ['pitoku', 'com.alvyntech.pitoku'] }],
      NSAppTransportSecurity: { NSAllowsArbitraryLoads: false },
      ITSAppUsesNonExemptEncryption: false,
    })
  })

  // preview is what the network capture uses, so it has to match what the store receives.
  it.each(['preview', 'production'] as const)('%s is built as a store build', (name) => {
    expect(profiles[name].env).toMatchObject({ PITOKU_STORE_BUILD: '1' })
    expect(profiles[name].developmentClient).toBeUndefined()
  })

  // The minimum of Expo SDK 58. The App Store asks for Xcode 26. An alias such as "latest" moves.
  it.each(['preview', 'production'] as const)(
    '%s pins an image with Xcode 26.4 or newer',
    (name) => {
      const [, major, minor] = /-xcode-(\d+)\.(\d+)$/.exec(profiles[name].ios?.image ?? '') ?? []
      expect(Number(major) * 100 + Number(minor)).toBeGreaterThanOrEqual(2604)
    },
  )
})

// Did this change? Review docs/privacidade/bibliotecas.md. This reads the generated project and the packages
// linked to it. Libraries that Gradle downloads also bring permissions, seen only in the APK or the AAB.
describe('Android permissions', () => {
  const page = readFileSync(join(root, 'docs/privacidade/bibliotecas.md'), 'utf8')
  const explained = (title: string) => {
    const section = page.split(`\n### ${title}\n`)[1]?.split(/\n##+ /)[0] ?? ''
    return [...section.matchAll(/^\| `([A-Z_]+)`/gm)].map(([, name]) => name!)
  }

  it('the project and the packages ask only for those that the libraries page explains', () => {
    const folders = [
      ...fromExpo.android.modules.flatMap(({ projects }) =>
        projects.map(({ sourceDir }) => sourceDir),
      ),
      ...Object.values(fromReactNative.android.dependencies).flatMap(
        ({ platforms }) => platforms.android?.sourceDir ?? [],
      ),
    ]
    const manifests = folders
      .flatMap((folder) => ['main', 'release'].map((type) => join(folder, 'src', type)))
      .map((folder) => join(folder, 'AndroidManifest.xml'))
      .filter((path) => existsSync(path))
    // Without this, a change in autolinking would let the test pass without reading any package.
    expect(manifests.some((path) => path.includes('expo-file-system'))).toBe(true)

    const permissions = [
      read('android/app/src/main/AndroidManifest.xml'),
      ...manifests.map((path) => readFileSync(path, 'utf8')),
    ].flatMap((manifest) =>
      [...manifest.matchAll(/<uses-permission[^>]*?android:name="([^"]+)"[^>]*>/g)]
        // Those blocked in blockedPermissions are in the manifest only to be removed from it.
        .filter(([request]) => !request.includes('tools:node="remove"'))
        .map(([, name]) => name!.replace(/^android\.permission\./, '')),
    )
    expect([...new Set(permissions)].toSorted()).toEqual(
      explained('Do projeto e dos pacotes').toSorted(),
    )
  })

  it('the page explains the biometric ones while the secure store brings that library', () => {
    const gradle = readFileSync(
      join(root, 'node_modules/expo-secure-store/android/build.gradle'),
      'utf8',
    )
    const fromGradle = explained('Das bibliotecas que o Gradle baixa')
    for (const permission of ['USE_BIOMETRIC', 'USE_FINGERPRINT']) {
      expect(fromGradle.includes(permission)).toBe(gradle.includes('androidx.biometric:biometric:'))
    }
  })
})
