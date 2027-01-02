/**
 * Deixa o diário fora do backup do sistema, porque a chave não vai junto e a v1 promete que os
 * dados ficam só no aparelho. Veja docs/adr/0005-chave-e-backup-do-banco.md.
 */
const { mkdirSync, writeFileSync } = require('node:fs')
const { join } = require('node:path')
const {
  AndroidConfig,
  CodeGenerator,
  withAndroidManifest,
  withAppDelegate,
  withDangerousMod,
} = require('expo/config-plugins')

const DOMAINS = [
  'root',
  'file',
  'database',
  'sharedpref',
  'external',
  'device_root',
  'device_file',
  'device_database',
  'device_sharedpref',
]

const excludeAll = (indent) =>
  DOMAINS.map((domain) => `${indent}<exclude domain="${domain}" path="."/>`).join('\n')

// No Android 12 ou mais novo, allowBackup="false" não impede a passagem direta para um aparelho
// novo em algumas marcas. Só estas regras impedem.
const EXTRACTION_RULES = `<?xml version="1.0" encoding="utf-8"?>
<data-extraction-rules>
  <cloud-backup>
${excludeAll('    ')}
  </cloud-backup>
  <device-transfer>
${excludeAll('    ')}
  </device-transfer>
</data-extraction-rules>
`

function withoutAndroidBackup(config) {
  config.android = { ...config.android, allowBackup: false }

  config = withDangerousMod(config, [
    'android',
    (mod) => {
      const folder = join(mod.modRequest.platformProjectRoot, 'app/src/main/res/xml')
      mkdirSync(folder, { recursive: true })
      writeFileSync(join(folder, 'data_extraction_rules.xml'), EXTRACTION_RULES)
      return mod
    },
  ])

  return withAndroidManifest(config, (mod) => {
    const app = AndroidConfig.Manifest.getMainApplicationOrThrow(mod.modResults)
    app.$['android:dataExtractionRules'] = '@xml/data_extraction_rules'
    return mod
  })
}

// Marca a pasta inteira, antes de o banco existir, para valer também para o -journal e o -wal.
// É a pasta padrão do expo-sqlite. Se a marcação falhar, o app abre do mesmo jeito: o backup
// levaria o arquivo cifrado sem a chave, e esse caso tem tela própria.
const MARK_FOLDER = `    if var databaseFolder = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask).first?
      .appendingPathComponent("SQLite", isDirectory: true) {
      try? FileManager.default.createDirectory(at: databaseFolder, withIntermediateDirectories: true)
      var resourceValues = URLResourceValues()
      resourceValues.isExcludedFromBackup = true
      try? databaseFolder.setResourceValues(resourceValues)
    }`

function withoutIosBackup(config) {
  return withAppDelegate(config, (mod) => {
    mod.modResults.contents = CodeGenerator.mergeContents({
      src: mod.modResults.contents,
      newSrc: MARK_FOLDER,
      tag: 'database-outside-backup',
      anchor: /let delegate = ReactNativeDelegate\(\)/,
      offset: 0,
      comment: '//',
    }).contents
    return mod
  })
}

module.exports = (config) => withoutIosBackup(withoutAndroidBackup(config))
