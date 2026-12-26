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

const DOMINIOS = [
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

const excluirTudo = (recuo) =>
  DOMINIOS.map((dominio) => `${recuo}<exclude domain="${dominio}" path="."/>`).join('\n')

// No Android 12 ou mais novo, allowBackup="false" não impede a passagem direta para um aparelho
// novo em algumas marcas. Só estas regras impedem.
const REGRAS_DE_EXTRACAO = `<?xml version="1.0" encoding="utf-8"?>
<data-extraction-rules>
  <cloud-backup>
${excluirTudo('    ')}
  </cloud-backup>
  <device-transfer>
${excluirTudo('    ')}
  </device-transfer>
</data-extraction-rules>
`

function semBackupNoAndroid(config) {
  config.android = { ...config.android, allowBackup: false }

  config = withDangerousMod(config, [
    'android',
    (mod) => {
      const pasta = join(mod.modRequest.platformProjectRoot, 'app/src/main/res/xml')
      mkdirSync(pasta, { recursive: true })
      writeFileSync(join(pasta, 'regras_de_extracao.xml'), REGRAS_DE_EXTRACAO)
      return mod
    },
  ])

  return withAndroidManifest(config, (mod) => {
    const app = AndroidConfig.Manifest.getMainApplicationOrThrow(mod.modResults)
    app.$['android:dataExtractionRules'] = '@xml/regras_de_extracao'
    return mod
  })
}

// Marca a pasta inteira, antes de o banco existir, para valer também para o -journal e o -wal.
// É a pasta padrão do expo-sqlite. Se a marcação falhar, o app abre do mesmo jeito: o backup
// levaria o arquivo cifrado sem a chave, e esse caso tem tela própria.
const MARCAR_PASTA = `    if var pastaDoBanco = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask).first?
      .appendingPathComponent("SQLite", isDirectory: true) {
      try? FileManager.default.createDirectory(at: pastaDoBanco, withIntermediateDirectories: true)
      var foraDoBackup = URLResourceValues()
      foraDoBackup.isExcludedFromBackup = true
      try? pastaDoBanco.setResourceValues(foraDoBackup)
    }`

function semBackupNoIphone(config) {
  return withAppDelegate(config, (mod) => {
    mod.modResults.contents = CodeGenerator.mergeContents({
      src: mod.modResults.contents,
      newSrc: MARCAR_PASTA,
      tag: 'banco-fora-do-backup',
      anchor: /let delegate = ReactNativeDelegate\(\)/,
      offset: 0,
      comment: '//',
    }).contents
    return mod
  })
}

module.exports = (config) => semBackupNoIphone(semBackupNoAndroid(config))
