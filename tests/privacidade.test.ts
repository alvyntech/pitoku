import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

import { testConnection } from '@/data/database/test-connection'
import { migrate } from '@/data/database/migrate'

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

describe('o que cada coluna guarda', () => {
  const SORTEADO = ['códigos sorteados', 'códigos sorteados'] as const

  // Como a política e a avaliação chamam cada coluna. Uma coluna nova só passa depois de entrar aqui
  // e nos dois textos.
  const COLUNAS: Record<string, readonly [naPolitica: string, naAvaliacao: string]> = {
    'profile.id': SORTEADO,
    'profile.nickname': ['um apelido', 'Apelido'],
    'profile.grade': ['o ano escolar', 'ano escolar'],
    'profile.region': ['o país da escola', 'país'],
    'profile.created_at': ['o dia e a hora em que o diário', 'quando o diário foi criado'],
    'goal.id': SORTEADO,
    'goal.profile_id': SORTEADO,
    'goal.text': ['as metas', 'A meta'],
    'goal.criterion': ['o critério de cada meta', 'o critério'],
    'goal.archived': ['o que já foi arquivado', 'se foi arquivada'],
    'goal.created_at': ['cada meta, cada apoio e cada registro foram guardados', 'foi guardada'],
    'support.id': SORTEADO,
    'support.profile_id': SORTEADO,
    'support.text': ['os apoios do plano escolar', 'O apoio combinado'],
    'support.archived': ['o que já foi arquivado', 'se foi arquivado'],
    'support.created_at': ['cada apoio e cada registro foram guardados', 'quando foi guardado'],
    'weekly_review.support_id': ['cada apoio aconteceu', 'por apoio'],
    'weekly_review.week': ['por semana', 'semana'],
    'weekly_review.answer': ['se cada apoio aconteceu', 'Sim, Em parte, Não ou Não sei'],
    'entry.id': SORTEADO,
    'entry.profile_id': SORTEADO,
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
    'entry_version.id': SORTEADO,
    'entry_version.entry_id': SORTEADO,
    'entry_version.content': ['como um registro era antes', 'Como o registro era antes'],
    'entry_version.changed_at': ['quando cada registro foi mudado', 'quando foi mudado'],
    'draft.profile_id': SORTEADO,
    'draft.content': ['o registro que você ainda está escrevendo', 'está sendo escrito'],
  }

  const [, politica] = /<h2 id="guarda">(.*?)<\/section>/s.exec(ler('site/privacidade/index.html'))!
  const avaliacao = ler('docs/privacidade/avaliacao-de-impacto.md')
  /** Só a célula que diz o que a tabela guarda. */
  const naTabela = (tabela: string) =>
    avaliacao
      .split('\n')
      .find((linha) => linha.startsWith(`| \`${tabela}\` |`))
      ?.split('|')[2]

  it('o mapa tem todas as colunas do banco, e nenhuma que saiu', async () => {
    const conexao = testConnection()
    await migrate(conexao)
    const linhas = await conexao.getAllAsync<{ columnName: string }>(
      `SELECT t.name || '.' || c.name AS columnName
       FROM pragma_table_list t JOIN pragma_table_info(t.name) c
       WHERE t.schema = 'main' AND t.type = 'table' AND t.name NOT LIKE 'sqlite_%'`,
      [],
    )
    expect(Object.keys(COLUNAS).sort()).toEqual(
      linhas.map(({ columnName: coluna }) => coluna).sort(),
    )
  })

  it.each(Object.entries(COLUNAS))('%s está nos dois textos', (coluna, textos) => {
    const [naPolitica, naAvaliacao] = textos
    expect(politica).toContain(naPolitica)
    expect(textos === SORTEADO ? avaliacao : naTabela(coluna.split('.')[0]!)).toContain(naAvaliacao)
  })
})
