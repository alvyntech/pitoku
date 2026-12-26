import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

import { MIGRACOES } from '@/data/banco/migracoes'

// A política promete que o app não envia o diário nem mede o uso. Estes testes acusam a mudança que
// tornaria isso falso sem ninguém reler docs/privacidade/ e site/privacidade/.
const raiz = fileURLToPath(new URL('..', import.meta.url))
const ler = (caminho: string) => readFileSync(join(raiz, caminho), 'utf8')

const codigo = ['src', 'app'].flatMap((pasta) =>
  readdirSync(join(raiz, pasta), { recursive: true, encoding: 'utf8' })
    .filter((arquivo) => /\.tsx?$/.test(arquivo) && !arquivo.includes('.test.'))
    .map((arquivo) => `${pasta}/${arquivo}`),
)
const comTrecho = (trecho: RegExp) => codigo.filter((arquivo) => trecho.test(ler(arquivo)))

describe('bibliotecas', () => {
  const listadas = [...ler('docs/privacidade/bibliotecas.md').matchAll(/^\| `([^`]+)` \|/gm)]
    .map(([, nome]) => nome!)
    // As permissões do Android também ficam em uma tabela.
    .filter((nome) => nome !== nome.toUpperCase())

  const nativas = ['android', 'ios'].flatMap((plataforma) => {
    const resolver = (comando: string) =>
      JSON.parse(
        execFileSync(
          process.execPath,
          [
            join(raiz, 'node_modules/expo-modules-autolinking/bin/expo-modules-autolinking.js'),
            ...[comando, '--platform', plataforma, '--json'],
          ],
          { cwd: raiz, encoding: 'utf8' },
        ),
      )
    const doExpo = resolver('resolve') as { modules: { packageName: string }[] }
    const doReactNative = resolver('react-native-config') as { dependencies: object }
    return [
      ...doExpo.modules.map(({ packageName }) => packageName),
      ...Object.keys(doReactNative.dependencies),
    ]
  })

  it('toda biblioteca que vai no app foi auditada, e nenhuma que saiu continua na lista', () => {
    const { dependencies } = JSON.parse(ler('package.json')) as { dependencies: object }
    const noApp = new Set([...Object.keys(dependencies), ...nativas])
    expect(listadas.toSorted()).toEqual([...noApp].toSorted())
  })

  it('nenhuma é de medição, anúncio ou relato de erros', () => {
    const { packages } = JSON.parse(ler('package-lock.json')) as { packages: object }
    const coletoras =
      /sentry|firebase|crashlytics|analytics|amplitude|mixpanel|posthog|segment|bugsnag|datadog|appsflyer|onesignal|fbsdk|admob|google-mobile-ads|expo-(insights|observe|updates|notifications|tracking-transparency)$/
    expect(Object.keys(packages).filter((pacote) => coletoras.test(pacote))).toEqual([])
  })
})

describe('código do app', () => {
  it('não usa a rede', () => {
    expect(
      comTrecho(
        /\bfetch\s*\(|expo\/fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon|\b(download|upload)\w*(Async|Task)\b|downloadFile/,
      ),
    ).toEqual([])
  })

  it('só abre os endereços da Ajuda e do Sobre, quando a família toca no link', () => {
    expect(comTrecho(/openURL|openBrowser/)).toEqual(['src/features/ajuda/LinkExterno.tsx'])
    expect(
      comTrecho(/https?:\/\//).filter((arquivo) => !arquivo.startsWith('src/localidades/')),
    ).toEqual(['src/features/sobre/enderecos.ts'])
  })
})

it('a avaliação de impacto diz o que cada tabela guarda', () => {
  const mapa = ler('docs/privacidade/avaliacao-de-impacto.md')
  const tabelas = [...MIGRACOES.join('\n').matchAll(/CREATE TABLE (\w+)/g)].map(([, nome]) => nome)
  expect(tabelas.length).toBeGreaterThan(0)
  for (const tabela of tabelas) expect(mapa).toContain(`| \`${tabela}\` |`)
})
