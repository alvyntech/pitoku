/**
 * Keeps the diary out of the system backup, because the key does not go with it and v1 promises that
 * the data stays only on the device. See docs/adr/0005-chave-e-backup-do-banco.md.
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

// On Android 12 or newer, allowBackup="false" does not stop the direct transfer to a new device on
// some brands. Only these rules do.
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

// Marks the whole folder, before the database exists, so that it also covers the -journal and the
// -wal. It is the expo-sqlite default folder. If marking fails, the app still opens: the backup would
// take the encrypted file without the key, and that case has its own screen.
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
