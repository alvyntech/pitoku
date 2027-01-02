import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

import { testConnection } from '@/data/database/test-connection'
import { migrate } from '@/data/database/migrate'

// The policy promises that the app does not send the diary or measure usage. These tests catch a change
// that would make this false without anyone rereading docs/privacidade/ and site/privacidade.
const root = fileURLToPath(new URL('..', import.meta.url))
const read = (path: string) => readFileSync(join(root, path), 'utf8')

const code = ['src', 'app'].flatMap((folder) =>
  readdirSync(join(root, folder), { recursive: true, encoding: 'utf8' })
    .filter((file) => /\.tsx?$/.test(file) && !file.includes('.test.'))
    .map((file) => `${folder}/${file}`),
)
const filesMatching = (pattern: RegExp) => code.filter((file) => pattern.test(read(file)))

describe('libraries', () => {
  const listed = [...read('docs/privacidade/bibliotecas.md').matchAll(/^\| `([^`]+)` \|/gm)]
    .map(([, name]) => name!)
    // The Android permissions are in a table too.
    .filter((name) => name !== name.toUpperCase())

  const native = ['android', 'ios'].flatMap((platform) => {
    const resolver = (command: string) =>
      JSON.parse(
        execFileSync(
          process.execPath,
          [
            join(root, 'node_modules/expo-modules-autolinking/bin/expo-modules-autolinking.js'),
            ...[command, '--platform', platform, '--json'],
          ],
          { cwd: root, encoding: 'utf8' },
        ),
      )
    const fromExpo = resolver('resolve') as { modules: { packageName: string }[] }
    const fromReactNative = resolver('react-native-config') as { dependencies: object }
    return [
      ...fromExpo.modules.map(({ packageName }) => packageName),
      ...Object.keys(fromReactNative.dependencies),
    ]
  })

  it('every library that goes in the app was audited, and none that left is still on the list', () => {
    const { dependencies } = JSON.parse(read('package.json')) as { dependencies: object }
    const inApp = new Set([...Object.keys(dependencies), ...native])
    expect(listed.toSorted()).toEqual([...inApp].toSorted())
  })

  it('none is for analytics, ads or crash reports', () => {
    const { packages } = JSON.parse(read('package-lock.json')) as { packages: object }
    const trackers =
      /sentry|firebase|crashlytics|analytics|amplitude|mixpanel|posthog|segment|bugsnag|datadog|appsflyer|onesignal|fbsdk|admob|google-mobile-ads|expo-(insights|observe|updates|notifications|tracking-transparency)$/
    expect(Object.keys(packages).filter((packageName) => trackers.test(packageName))).toEqual([])
  })
})

describe('app code', () => {
  it('does not use the network', () => {
    expect(
      filesMatching(
        /\bfetch\s*\(|expo\/fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon|\b(download|upload)\w*(Async|Task)\b|downloadFile/,
      ),
    ).toEqual([])
  })

  it('only opens the addresses of Help and About, when the family presses the link', () => {
    expect(filesMatching(/openURL|openBrowser/)).toEqual(['src/features/help/ExternalLink.tsx'])
    expect(filesMatching(/https?:\/\//).filter((file) => !file.startsWith('src/regions/'))).toEqual(
      ['src/features/about/links.ts'],
    )
  })
})

describe('what each column stores', () => {
  const RANDOM = ['códigos sorteados', 'códigos sorteados'] as const

  // What the policy and the assessment call each column. A new column only passes once it is added here
  // and to both texts.
  const COLUMNS: Record<string, readonly [inPolicy: string, inAssessment: string]> = {
    'profile.id': RANDOM,
    'profile.nickname': ['um apelido', 'Apelido'],
    'profile.grade': ['o ano escolar', 'ano escolar'],
    'profile.region': ['o país da escola', 'país'],
    'profile.created_at': ['o dia e a hora em que o diário', 'quando o diário foi criado'],
    'goal.id': RANDOM,
    'goal.profile_id': RANDOM,
    'goal.text': ['as metas', 'A meta'],
    'goal.criterion': ['o critério de cada meta', 'o critério'],
    'goal.archived': ['o que já foi arquivado', 'se foi arquivada'],
    'goal.created_at': ['cada meta, cada apoio e cada registro foram guardados', 'foi guardada'],
    'support.id': RANDOM,
    'support.profile_id': RANDOM,
    'support.text': ['os apoios do plano escolar', 'O apoio combinado'],
    'support.archived': ['o que já foi arquivado', 'se foi arquivado'],
    'support.created_at': ['cada apoio e cada registro foram guardados', 'quando foi guardado'],
    'weekly_review.support_id': ['cada apoio aconteceu', 'por apoio'],
    'weekly_review.week': ['por semana', 'semana'],
    'weekly_review.answer': ['se cada apoio aconteceu', 'Sim, Em parte, Não ou Não sei'],
    'entry.id': RANDOM,
    'entry.profile_id': RANDOM,
    'entry.type': ['o tipo', 'Tipo'],
    'entry.date': ['a data', 'data'],
    'entry.note': ['a sua observação', 'texto livre'],
    'entry.role': ['quem participou', 'papel'],
    'entry.channel': ['em uma conversa, também o meio', 'meio da conversa'],
    'entry.hours_out': ['as horas fora', 'horas fora'],
    'entry.waiting': ['se falta resposta', 'resposta pendente'],
    'entry.replied_on': ['o dia da resposta', 'dia da resposta'],
    'entry.support_id': ['o apoio que ajudou', 'apoio que ajudou'],
    'entry.created_at': ['cada registro foram guardados', 'quando foi guardado'],
    'entry_version.id': RANDOM,
    'entry_version.entry_id': RANDOM,
    'entry_version.content': ['como um registro era antes', 'Como o registro era antes'],
    'entry_version.changed_at': ['quando cada registro foi mudado', 'quando foi mudado'],
    'draft.profile_id': RANDOM,
    'draft.content': ['o registro que você ainda está escrevendo', 'está sendo escrito'],
  }

  const [, policy] = /<h2 id="guarda">(.*?)<\/section>/s.exec(read('site/privacidade/index.html'))!
  const assessment = read('docs/privacidade/avaliacao-de-impacto.md')
  /** Only the cell that says what the table stores. */
  const inTable = (table: string) =>
    assessment
      .split('\n')
      .find((line) => line.startsWith(`| \`${table}\` |`))
      ?.split('|')[2]

  it('the map has every column of the database, and none that left', async () => {
    const connection = testConnection()
    await migrate(connection)
    const rows = await connection.getAllAsync<{ columnName: string }>(
      `SELECT t.name || '.' || c.name AS columnName
       FROM pragma_table_list t JOIN pragma_table_info(t.name) c
       WHERE t.schema = 'main' AND t.type = 'table' AND t.name NOT LIKE 'sqlite_%'`,
      [],
    )
    expect(Object.keys(COLUMNS).sort()).toEqual(rows.map(({ columnName: column }) => column).sort())
  })

  it.each(Object.entries(COLUMNS))('%s is in both texts', (column, texts) => {
    const [inPolicy, inAssessment] = texts
    expect(policy).toContain(inPolicy)
    expect(texts === RANDOM ? assessment : inTable(column.split('.')[0]!)).toContain(inAssessment)
  })
})
