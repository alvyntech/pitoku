import { readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { LOCALIDADES } from '@/localidades'
import { IDIOMAS } from '.'

/** Cada chave com o tipo do valor, como “inicio.titulo: string”. */
function chaves(valor: object, prefixo = ''): string[] {
  return Object.entries(valor).flatMap(([chave, filho]) =>
    typeof filho === 'object' && filho !== null
      ? chaves(filho, `${prefixo}${chave}.`)
      : [`${prefixo}${chave}: ${typeof filho}`],
  )
}

function semTexto(valor: object, prefixo = ''): string[] {
  return Object.entries(valor).flatMap(([chave, filho]) => {
    const caminho = prefixo + chave
    if (typeof filho === 'function') return []
    if (typeof filho === 'object' && filho !== null) return semTexto(filho, `${caminho}.`)
    return typeof filho === 'string' && filho.trim() ? [] : [caminho]
  })
}

const casos = Object.entries(IDIOMAS).flatMap(([idioma, criar]) =>
  LOCALIDADES.map((localidade) => ({ idioma, criar, localidade, lugar: localidade.lugar })),
)

describe.each(casos)('$idioma com os termos de $lugar', ({ criar, localidade }) => {
  const textos = criar(localidade.termos)

  it('tem as mesmas chaves que o português', () => {
    const base = IDIOMAS['pt-BR'](localidade.termos)
    expect(chaves(textos).sort()).toEqual(chaves(base).sort())
  })

  it('não tem texto vazio', () => {
    expect(semTexto(textos)).toEqual([])
  })
})

it.each(Object.entries(IDIOMAS))('%s usa todos os arquivos da pasta', (idioma, criar) => {
  const pasta = fileURLToPath(new URL(idioma, import.meta.url))
  const arquivos = readdirSync(pasta)
    .filter((nome) => nome !== 'index.ts')
    .map((nome) => nome.replace(/\.ts$/, ''))
  expect(Object.keys(criar(LOCALIDADES[0]!.termos)).sort()).toEqual(arquivos.sort())
})

it('a conferência acusa chave que falta e texto vazio', () => {
  expect(chaves({ hoje: { titulo: 'Hoje' } })).not.toEqual(chaves({ hoje: {} }))
  expect(semTexto({ hoje: { titulo: ' ', ajuda: undefined, dias: () => '' } })).toEqual([
    'hoje.titulo',
    'hoje.ajuda',
  ])
})
